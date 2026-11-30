import { GOOGLE, startGuest } from '@/account/__fixtures__/account-harness';
import { C, L, RAW, U } from '@/cloud-save/__fixtures__/player-data';
import { startLive, type SyncHarness } from '@/cloud-save/__fixtures__/sync-harness';
import { mergePlayerData, playerContentJson } from '@/cloud-save/merge';
import { createDefaultPlayerData } from '@/player/defaults';
import { type PlayerData } from '@/player/types';

/**
 * The account flows against the real cloud sync controller (the sync harness): the switch merge
 * (AC-15) and the sign-out hold (AC-20).
 */

beforeEach(() => {
  jest.useFakeTimers({ now: 10_000_000 });
});

afterEach(() => {
  jest.useRealTimers();
});

/** An account controller that shares the sync harness's auth and drives its cloud controller. */
function connect(sync: SyncHarness, user = GOOGLE) {
  return startGuest({
    user,
    overrides: {
      getAuthUser: () => sync.deps.getAuthUser(),
      subscribeAuthUser: sync.deps.subscribeAuthUser,
      flushCloudSave: () => sync.controller.flush(),
      holdCloudSave: () => sync.controller.hold(),
      releaseCloudSave: (options) => sync.controller.release(options),
      resetPlayerData: () => {
        sync.changeLocal(createDefaultPlayerData(Date.now(), () => 0));
        return true;
      },
    },
  });
}

/** The writes sent after the first `count`, by uid. */
function uidsAfter(sync: SyncHarness, count: number): string[] {
  return sync.writes.slice(count).map((write) => write.uid);
}

describe('switching to the account that owns the Google account (AC-15)', () => {
  it.each([
    ['an untouched fresh install', U],
    ['a local copy newer than the account', L],
  ] as const)('merges with %s and writes only to the new uid', async (_name, local) => {
    const sync = await startLive({ local }, 'guest');
    const h = connect(sync, { uid: 'guest', isAnonymous: true, hasGoogle: false, email: null });
    expect(h.state().kind).toBe('guest');
    const writesBefore = sync.writeCount();
    const updatesBefore = sync.deps.updateLocal.mock.calls.length;

    h.controller.signInWithGoogle('prompt');
    await h.resolveToken();
    await h.resolveLink('switched', { ...GOOGLE, uid: 'account' });
    // Nothing touched the player document between the failed link and the merge.
    expect(sync.deps.updateLocal.mock.calls.length).toBe(updatesBefore);
    expect(sync.local()).toBe(local);

    sync.setAuth('signedIn', 'account');
    expect(h.state()).toMatchObject({ kind: 'google', email: 'player@example.com' });
    expect(sync.deps.readCloud).toHaveBeenLastCalledWith('account');
    await sync.resolveRead(RAW);
    const expected = mergePlayerData(local, C, 'accountSwitch');
    expect(playerContentJson(sync.local())).toBe(playerContentJson(expected));
    expect(sync.local().prompts).toEqual(expected.prompts);
    await sync.resolveWrite();
    expect(uidsAfter(sync, writesBefore)).toEqual(['account']);
    expect(sync.status()).toBe('live');

    sync.changeLocal({ coins: 42 });
    jest.advanceTimersByTime(3_000);
    expect(uidsAfter(sync, writesBefore)).toEqual(['account', 'account']);
  });

  it('takes the account’s balances over an untouched copy (M0), and its name (M4)', async () => {
    const sync = await startLive({ local: U }, 'guest');
    const h = connect(sync, { uid: 'guest', isAnonymous: true, hasGoogle: false, email: null });
    h.controller.signInWithGoogle('settings');
    await h.resolveToken();
    await h.resolveLink('switched', { ...GOOGLE, uid: 'account' });
    sync.setAuth('signedIn', 'account');
    await sync.resolveRead(RAW);
    const merged: PlayerData = sync.local();
    expect(merged).toMatchObject({ coins: C.coins, displayName: C.displayName, noAds: true });
    expect(merged.prompts).toEqual({ ...C.prompts, signInShown: 2, rateShown: 1, rateDone: true });
  });
});

describe('coins after a switch (M9)', () => {
  it('keeps the account’s coins and adds what the guest gained on this phone', async () => {
    // The guest's copy is newer than the account's and 150 coins above the 200 it started with.
    const sync = await startLive({ local: { ...L, coins: 350 } }, 'guest');
    const h = connect(sync, { uid: 'guest', isAnonymous: true, hasGoogle: false, email: null });
    const readsBefore = sync.deps.readCloud.mock.calls.length;
    h.controller.signInWithGoogle('prompt');
    await h.resolveToken();
    await h.resolveLink('switched', { ...GOOGLE, uid: 'account' });
    // Held: nothing is read for the account before the switch is known.
    expect(sync.deps.readCloud.mock.calls.length).toBe(readsBefore);
    sync.setAuth('signedIn', 'account');
    await sync.resolveRead(RAW);
    expect(sync.local().coins).toBe(C.coins + 150);
    await sync.resolveWrite();
    expect(sync.lastWrite()).toMatchObject({ uid: 'account' });
  });

  it('takes off what the guest spent of the coins it started with', async () => {
    const sync = await startLive({ local: { ...L, coins: 50 } }, 'guest');
    const h = connect(sync, { uid: 'guest', isAnonymous: true, hasGoogle: false, email: null });
    h.controller.signInWithGoogle('prompt');
    await h.resolveToken();
    await h.resolveLink('switched', { ...GOOGLE, uid: 'account' });
    sync.setAuth('signedIn', 'account');
    await sync.resolveRead(RAW);
    expect(sync.local().coins).toBe(C.coins - 150);
    expect(sync.status()).toBe('live');
  });
});

describe('sign-out never writes to the account after the hold (AC-20)', () => {
  it('flushes to the account, then writes the fresh guest only to the new uid', async () => {
    const sync = await startLive({ local: L }, 'guest');
    const h = connect(sync, GOOGLE);
    expect(h.state().kind).toBe('google');
    sync.changeLocal({ coins: 777 });

    h.controller.signOut();
    const flushWrite = sync.lastWrite();
    expect(flushWrite).toMatchObject({ uid: 'guest' });
    expect(flushWrite.data.coins).toBe(777);
    await sync.resolveWrite(flushWrite);
    const writesAtHold = sync.writeCount();

    sync.setAuth('signingIn');
    await h.resolveSignOutBeforeAuthChange();
    expect(sync.local().coins).not.toBe(777);
    jest.advanceTimersByTime(60_000);
    expect(sync.writeCount()).toBe(writesAtHold);

    sync.setAuth('signedIn', 'new-guest');
    expect(sync.deps.readCloud).toHaveBeenLastCalledWith('new-guest');
    await sync.resolveRead(null);
    expect(uidsAfter(sync, writesAtHold)).toEqual(['new-guest']);
    expect(sync.lastWrite().data.currentLevel).toBe(1);
    expect(sync.writes.slice(writesAtHold).some((write) => write.uid === 'guest')).toBe(false);
  });

  it('a failed flush leaves cloud save live for the account', async () => {
    const sync = await startLive({ local: L }, 'guest');
    const h = connect(sync, GOOGLE);
    h.controller.signOut();
    await sync.rejectWrite({ code: 'unavailable' });
    expect(h.state().notice).toEqual({ kind: 'signOutFailed' });
    expect(sync.status()).toBe('live');
    sync.changeLocal({ coins: 5 });
    jest.advanceTimersByTime(3_000);
    expect(sync.lastWrite().uid).toBe('guest');
  });
});
