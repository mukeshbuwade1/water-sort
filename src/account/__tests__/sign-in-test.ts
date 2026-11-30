import {
  flush,
  GOOGLE,
  GUEST,
  startGoogle,
  startGuest,
  WARNINGS,
  warnCount,
} from '@/account/__fixtures__/account-harness';
import { GOOGLE_TOKEN_TIMEOUT_MS, MAX_ID_TOKEN_LENGTH } from '@/account/account-core';

jest.mock('@/player/store', () => ({ updatePlayer: jest.fn(), resetPlayerData: jest.fn() }));

const store =
  jest.requireMock<Record<'updatePlayer' | 'resetPlayerData', jest.Mock>>('@/player/store');

beforeEach(() => {
  jest.useFakeTimers();
  store.updatePlayer.mockClear();
  store.resetPlayerData.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('signInWithGoogle: the guard (AC-13)', () => {
  it('starts the flow and turns busy, synchronously, so a double tap does nothing', () => {
    const h = startGuest();
    expect(h.controller.signInWithGoogle('settings')).toBe(true);
    expect(h.state()).toMatchObject({ busy: 'signIn', notice: null });
    expect(h.controller.signInWithGoogle('settings')).toBe(false);
    expect(h.native.getGoogleIdToken).toHaveBeenCalledTimes(1);
    expect(h.native.getGoogleIdToken).toHaveBeenCalledWith('123-abc.apps.googleusercontent.com');
  });

  it.each([
    ['sign-in is unavailable', { webClientId: null }],
    ['sign-in is connecting', { auth: { status: 'signingIn', uid: null } }],
    ['a Google account is signed in', { user: GOOGLE }],
  ] as const)('does nothing when %s', (_name, options) => {
    const h = startGuest(options);
    expect(h.controller.signInWithGoogle('profile')).toBe(false);
    expect(h.state().busy).toBeNull();
    expect(h.native.getGoogleIdToken).not.toHaveBeenCalled();
  });

  it('does nothing while another action is busy', () => {
    const h = startGoogle();
    h.controller.signOut();
    h.setUser(GUEST);
    h.emitIdToken();
    expect(h.state()).toMatchObject({ kind: 'guest', busy: 'signOut' });
    expect(h.controller.signInWithGoogle('profile')).toBe(false);
  });

  it('clears an earlier notice when it starts', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('prompt');
    await h.rejectToken({ code: 'ERR_NO_CREDENTIAL' });
    expect(h.state().notice).not.toBeNull();
    h.controller.signInWithGoogle('prompt');
    expect(h.state().notice).toBeNull();
  });
});

describe('signInWithGoogle: success (AC-14, AC-18)', () => {
  it('links the token to the guest and switches to the signed-in view', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('prompt');
    await h.resolveToken('id-token');
    expect(h.firebase.linkGoogle).toHaveBeenCalledWith('id-token');
    await h.resolveLink('linked');
    expect(h.state()).toEqual({
      signIn: 'available',
      unavailableReason: null,
      kind: 'google',
      email: 'player@example.com',
      busy: null,
      notice: { kind: 'signedIn', result: 'linked', placement: 'prompt' },
    });
    expect(h.events()).toEqual([
      ['sign_in_success', { method: 'google', result: 'linked', placement: 'prompt' }],
    ]);
    expect(h.deps.announce).toHaveBeenCalledWith('Signed in with Google.');
    expect(h.warnings()).toEqual([]);
  });

  it('reports a switch to the account that already had the Google account', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('settings');
    await h.resolveToken();
    await h.resolveLink('switched', { ...GOOGLE, uid: 'account' });
    expect(h.state()).toMatchObject({
      kind: 'unknown',
      busy: null,
      notice: { kind: 'signedIn', result: 'switched', placement: 'settings' },
    });
    h.setAuth('signedIn', 'account');
    expect(h.state()).toMatchObject({ kind: 'google', email: 'player@example.com' });
    expect(h.events()).toEqual([
      ['sign_in_success', { method: 'google', result: 'switched', placement: 'settings' }],
    ]);
  });

  it('writes nothing to the player document, and resets nothing', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('profile');
    await h.resolveToken();
    await h.resolveLink();
    expect(store.updatePlayer).not.toHaveBeenCalled();
    expect(store.resetPlayerData).not.toHaveBeenCalled();
    expect(h.deps.resetPlayerData).not.toHaveBeenCalled();
  });
});

describe('signInWithGoogle: cloud save around the link (M9)', () => {
  it('holds cloud save only while linking, and releases at once after a link', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('prompt');
    expect(h.order).toEqual([]);
    await h.resolveToken();
    expect(h.order).toEqual(['hold']);
    await h.resolveLink('linked');
    expect(h.order).toEqual(['hold', 'release']);
  });

  it('after a switch, releases for the account-switch merge once the uid has changed', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('settings');
    await h.resolveToken();
    await h.resolveLink('switched', { ...GOOGLE, uid: 'account' });
    expect(h.order).toEqual(['hold']);
    h.setAuth('signedIn', 'account');
    expect(h.order).toEqual(['hold', 'release:switch']);
  });

  it('releases when the link fails, and never holds when no token came', async () => {
    const failed = startGuest();
    failed.controller.signInWithGoogle('prompt');
    await failed.resolveToken();
    await failed.rejectLink({ code: 'auth/network-request-failed' });
    expect(failed.order).toEqual(['hold', 'release']);

    const cancelled = startGuest();
    cancelled.controller.signInWithGoogle('prompt');
    await cancelled.rejectToken({ code: 'ERR_CANCELLED' });
    expect(cancelled.deps.holdCloudSave).not.toHaveBeenCalled();
  });
});

describe('signInWithGoogle: cancel and failures (AC-16, AC-17)', () => {
  it('a cancel shows nothing and changes nothing', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('prompt');
    await h.rejectToken({ code: 'ERR_CANCELLED', message: 'Google sign-in was cancelled.' });
    expect(h.state()).toMatchObject({ kind: 'guest', busy: null, notice: null });
    expect(h.events()).toEqual([
      ['sign_in_failed', { method: 'google', reason: 'cancelled', placement: 'prompt' }],
    ]);
    expect(h.firebase.linkGoogle).not.toHaveBeenCalled();
    expect(h.warnings()).toEqual([]);
    expect(h.deps.announce).not.toHaveBeenCalled();
  });

  it.each([
    ['ERR_NO_CREDENTIAL', 'no_account'],
    ['ERR_GET_CREDENTIAL', 'other'],
    ['ERR_PROVIDER_CONFIG', 'other'],
    ['ERR_NO_ACTIVITY', 'other'],
  ] as const)('a native %s leaves the %s notice', async (code, reason) => {
    const h = startGuest();
    h.controller.signInWithGoogle('settings');
    await h.rejectToken({ code });
    expect(h.state()).toMatchObject({
      kind: 'guest',
      busy: null,
      notice: { kind: 'signInFailed', reason, placement: 'settings' },
    });
    expect(h.events()).toEqual([
      ['sign_in_failed', { method: 'google', reason, placement: 'settings' }],
    ]);
    expect(h.warnings()).toEqual([[WARNINGS.G2, code]]);
  });

  it.each([
    ['auth/network-request-failed', 'network'],
    ['auth/operation-not-allowed', 'unavailable'],
    ['auth/invalid-credential', 'other'],
    ['auth/user-mismatch', 'other'],
  ] as const)('a link rejecting with %s leaves the %s notice', async (code, reason) => {
    const h = startGuest();
    h.controller.signInWithGoogle('profile');
    await h.resolveToken();
    await h.rejectLink({ code });
    expect(h.state()).toMatchObject({
      kind: 'guest',
      notice: { kind: 'signInFailed', reason, placement: 'profile' },
    });
    expect(h.firebase.signOut).not.toHaveBeenCalled();
  });

  it.each(['', 42, null, 'x'.repeat(MAX_ID_TOKEN_LENGTH + 1)])(
    'a bad token (%#) is other, and is never linked',
    async (token) => {
      const h = startGuest();
      h.controller.signInWithGoogle('prompt');
      await h.resolveToken(token);
      expect(h.state().notice).toEqual({
        kind: 'signInFailed',
        reason: 'other',
        placement: 'prompt',
      });
      expect(h.firebase.linkGoogle).not.toHaveBeenCalled();
    },
  );

  it('a user who is no longer the anonymous guest is other', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('prompt');
    h.setUser({ ...GUEST, isAnonymous: false });
    await h.resolveToken();
    expect(h.state().notice).toMatchObject({ kind: 'signInFailed', reason: 'other' });
    expect(h.firebase.linkGoogle).not.toHaveBeenCalled();
  });

  it('warns G2 once per session', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('prompt');
    await h.rejectToken({ code: 'ERR_GET_CREDENTIAL' });
    h.controller.signInWithGoogle('prompt');
    await h.rejectToken({ code: 'ERR_NO_CREDENTIAL' });
    expect(warnCount(h, WARNINGS.G2)).toBe(1);
  });
});

describe('signInWithGoogle: timeout and late results (AC-19)', () => {
  it('fails as network after 120 s and ignores the late token', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('settings');
    jest.advanceTimersByTime(GOOGLE_TOKEN_TIMEOUT_MS - 1);
    await Promise.resolve();
    expect(h.state().busy).toBe('signIn');
    jest.advanceTimersByTime(1);
    await h.resolveToken('late-token');
    expect(h.state()).toMatchObject({
      busy: null,
      notice: { kind: 'signInFailed', reason: 'network', placement: 'settings' },
    });
    expect(h.warnings()).toEqual([[WARNINGS.G2, 'timeout']]);
    expect(h.firebase.linkGoogle).not.toHaveBeenCalled();
  });

  it('a late result of an earlier flow never changes the next flow', async () => {
    const h = startGuest();
    h.controller.signInWithGoogle('settings');
    jest.advanceTimersByTime(GOOGLE_TOKEN_TIMEOUT_MS);
    await flush();
    expect(h.controller.signInWithGoogle('profile')).toBe(true);
    const first = h.tokens.pending[0];
    first?.resolve('stale-token');
    await h.resolveToken('fresh-token');
    expect(h.firebase.linkGoogle).toHaveBeenCalledTimes(1);
    expect(h.firebase.linkGoogle).toHaveBeenCalledWith('fresh-token');
  });
});
