import { C, L, NEWER_SCHEMA_VERSION, U } from '@/cloud-save/__fixtures__/player-data';
import {
  createSyncHarness,
  HOUR_MS,
  startLive,
  startReading,
  warnCount,
  WARNINGS,
  type SyncHarness,
} from '@/cloud-save/__fixtures__/sync-harness';
import { mergePlayerData } from '@/cloud-save/merge';

const T0 = 10_000_000;

function expectNothingSubscribed(h: SyncHarness): void {
  expect(h.deps.subscribeAuthUser).not.toHaveBeenCalled();
  expect(h.deps.subscribeLocal).not.toHaveBeenCalled();
  expect(h.deps.subscribeAppActive).not.toHaveBeenCalled();
}

beforeEach(() => {
  jest.useFakeTimers({ now: T0 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('cloud sync controller: start and gating', () => {
  it('S1: is idle before start', () => {
    const h = createSyncHarness();
    expect(h.status()).toBe('idle');
    expect(h.resolveDeps).not.toHaveBeenCalled();
  });

  it('S2: is off when Firebase is off', () => {
    const h = createSyncHarness({ available: false });
    h.controller.start();
    expect(h.status()).toBe('off');
    expectNothingSubscribed(h);
    expect(h.readCount()).toBe(0);
  });

  it('S3: is off, subscribing to nothing, when this session does not save locally', () => {
    const h = createSyncHarness({ canSave: false });
    h.controller.start();
    h.setAuth('signedIn', 'u1');
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.status()).toBe('off');
    expectNothingSubscribed(h);
    expect(h.readCount()).toBe(0);
    expect(h.writeCount()).toBe(0);
  });

  it('S4: is off when auth is unavailable at start', () => {
    const h = createSyncHarness({ auth: { status: 'unavailable', uid: null } });
    h.controller.start();
    h.setAuth('signedIn', 'u1');
    expect(h.status()).toBe('off');
    expect(h.readCount()).toBe(0);
    expect(h.writeCount()).toBe(0);
  });

  it('S4: turns off when auth becomes unavailable while live', async () => {
    const h = await startLive();
    h.setAuth('unavailable');
    expect(h.status()).toBe('off');
    h.changeLocal({ coins: 150 });
    h.setActive(false);
    h.setActive(true);
    h.setAuth('signedIn', 'u1');
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.readCount()).toBe(1);
    expect(h.writeCount()).toBe(1);
    expect(h.unsubscribers.every((unsubscribe) => unsubscribe.mock.calls.length === 1)).toBe(true);
  });

  it('S27: a second start does nothing', () => {
    const h = createSyncHarness();
    h.controller.start();
    h.controller.start();
    expect(h.resolveDeps).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeAuthUser).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeLocal).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeAppActive).toHaveBeenCalledTimes(1);
  });

  it('S28: waits for the foreground before reading', () => {
    const h = createSyncHarness({ active: false });
    h.controller.start();
    h.setAuth('signedIn', 'u1');
    expect(h.readCount()).toBe(0);
    expect(h.status()).toBe('waiting');
    h.setActive(true);
    expect(h.readCount()).toBe(1);
    expect(h.status()).toBe('reading');
  });

  it('reads at once when already signed in at start', () => {
    const h = createSyncHarness({ auth: { status: 'signedIn', uid: 'u1' } });
    h.controller.start();
    expect(h.deps.readCloud).toHaveBeenCalledWith('u1');
    expect(h.status()).toBe('reading');
  });
});

describe('cloud sync controller: initial sync', () => {
  it('S5: waits while signed out, then reads once on sign-in', () => {
    const h = createSyncHarness();
    h.controller.start();
    expect(h.status()).toBe('waiting');
    h.setAuth('signingIn');
    expect(h.status()).toBe('waiting');
    h.setAuth('signedIn', 'u1');
    expect(h.status()).toBe('reading');
    expect(h.deps.readCloud).toHaveBeenCalledTimes(1);
    expect(h.deps.readCloud).toHaveBeenCalledWith('u1');
    expect(h.writeCount()).toBe(0);
  });

  it('S6: writes the local document when there is no cloud copy', async () => {
    const h = startReading();
    await h.resolveRead(null);
    expect(h.status()).toBe('live');
    expect(h.deps.updateLocal).not.toHaveBeenCalled();
    expect(h.writeCount()).toBe(1);
    expect(h.deps.writeCloud).toHaveBeenCalledWith('u1', L);
  });

  it('S7: merges an older cloud copy and writes the result', async () => {
    const h = startReading();
    await h.resolveRead({ ...C, serverUpdatedAt: { seconds: 1, nanoseconds: 0 } });
    const expected = { ...mergePlayerData(L, C), updatedAt: T0 };
    expect(h.local()).toEqual(expected);
    expect(h.deps.updateLocal).toHaveBeenCalledTimes(1);
    expect(h.writeCount()).toBe(1);
    expect(h.deps.writeCloud).toHaveBeenCalledWith('u1', expected);
    expect(h.status()).toBe('live');
  });

  it('S8: takes the balances and name from a newer cloud copy', async () => {
    const h = startReading();
    await h.resolveRead({ ...C, updatedAt: T0 - 1000 });
    expect(h.local().coins).toBe(900);
    expect(h.local().displayName).toBe('Cloud Name');
    expect(h.writeCount()).toBe(1);
    expect(h.lastWrite().data).toBe(h.local());
  });

  it('S9: pauses for the session when the cloud copy has a newer schema', async () => {
    const h = startReading();
    const before = h.local();
    await h.resolveRead({ ...C, schemaVersion: NEWER_SCHEMA_VERSION });
    expect(h.status()).toBe('blocked');
    expect(h.local()).toBe(before);
    h.changeLocal({ coins: 150 });
    jest.advanceTimersByTime(HOUR_MS);
    h.setActive(false);
    h.setActive(true);
    h.setAuth('signedOut');
    h.setAuth('signedIn', 'u1');
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.status()).toBe('blocked');
    expect(h.writeCount()).toBe(0);
    expect(h.readCount()).toBe(1);
    expect(warnCount(h, WARNINGS.C3)).toBe(1);
    expect(h.warnings()).toEqual([[WARNINGS.C3, 'schemaVersion']]);
  });

  it('S10: ignores invalid cloud fields and warns once with their names', async () => {
    const h = startReading();
    await h.resolveRead({ ...C, coins: 'abc', currentLevel: 99999 });
    expect(h.local().coins).toBe(100);
    expect(h.local().currentLevel).toBe(5);
    expect(h.warnings()).toEqual([[WARNINGS.C4, 'coins, currentLevel']]);
    expect(h.writeCount()).toBe(1);
  });

  it('commits nothing when the merge changes no content, and still writes once', async () => {
    const h = startReading();
    await h.resolveRead({ ...L, updatedAt: 4000 });
    expect(h.local()).toBe(L);
    expect(h.writeCount()).toBe(1);
    expect(h.lastWrite().data).toBe(L);
  });

  it('S29: restores a changed cloud copy over an untouched local copy', async () => {
    const h = startReading({ local: U });
    await h.resolveRead(C);
    expect(h.local().coins).toBe(900);
    expect(h.local().currentLevel).toBe(8);
    expect(h.local().displayName).toBe('Cloud Name');
    expect(h.writeCount()).toBe(1);
  });
});
