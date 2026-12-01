import {
  createAccountHarness,
  GOOGLE,
  startGoogle,
  startGuest,
  WARNINGS,
  warnCount,
} from '@/account/__fixtures__/account-harness';
import { CLEAR_CREDENTIAL_TIMEOUT_MS } from '@/account/account-core';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('signOutAccount: the guard (AC-20)', () => {
  it('turns busy and returns true for a signed-in Google account', () => {
    const h = startGoogle();
    expect(h.controller.signOut()).toBe(true);
    expect(h.state()).toMatchObject({ busy: 'signOut', notice: null });
    expect(h.controller.signOut()).toBe(false);
    expect(h.controller.deleteAccount()).toBe(false);
    expect(h.deps.flushCloudSave).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a guest', {}],
    ['Firebase off', { user: GOOGLE, firebase: false }],
    ['local saving off', { user: GOOGLE, canSave: false }],
  ] as const)('does nothing for %s', (_name, options) => {
    const h = startGuest(options);
    expect(h.controller.signOut()).toBe(false);
    expect(h.controller.deleteAccount()).toBe(false);
    expect(h.state().busy).toBeNull();
    expect(h.order).toEqual([]);
  });

  it('does nothing before start, when the kind is not known', () => {
    const h = createAccountHarness({ user: GOOGLE });
    expect(h.controller.signOut()).toBe(false);
  });
});

describe('signOutAccount: the flow (AC-20)', () => {
  it('flushes, holds, signs out, resets, releases, then clears Credential Manager', async () => {
    const h = startGoogle();
    h.controller.signOut();
    await h.resolveFlush(true);
    expect(h.order).toEqual(['flush', 'hold', 'signOut']);
    await h.resolveSignOut();
    expect(h.order).toEqual(['flush', 'hold', 'signOut', 'reset', 'release', 'clear']);
    expect(h.state().busy).toBe('signOut');
    await h.resolveClear();
    expect(h.state()).toMatchObject({
      kind: 'unknown',
      email: null,
      busy: null,
      notice: { kind: 'signedOut' },
    });
    expect(h.events()).toEqual([['sign_out']]);
    expect(h.deps.announce).toHaveBeenCalledWith('Signed out.');
    expect(h.warnings()).toEqual([]);
  });

  it('a failed flush changes nothing', async () => {
    const h = startGoogle();
    h.controller.signOut();
    await h.resolveFlush(false);
    expect(h.order).toEqual(['flush']);
    expect(h.state()).toMatchObject({
      kind: 'google',
      busy: null,
      notice: { kind: 'signOutFailed' },
    });
    expect(h.warnings()).toEqual([[WARNINGS.G3, 'flush']]);
    expect(h.events()).toEqual([]);
  });

  it('a signOut rejection releases the hold and does not reset', async () => {
    const h = startGoogle();
    h.controller.signOut();
    await h.resolveFlush(true);
    await h.rejectSignOut({ code: 'auth/network-request-failed' });
    expect(h.order).toEqual(['flush', 'hold', 'signOut', 'release']);
    expect(h.state()).toMatchObject({
      kind: 'google',
      busy: null,
      notice: { kind: 'signOutFailed' },
    });
    expect(h.warnings()).toEqual([[WARNINGS.G3, 'auth/network-request-failed']]);
    expect(h.native.clearCredentialState).not.toHaveBeenCalled();
  });

  it('ignores a failed clear, warning G4 once', async () => {
    const h = startGoogle();
    h.controller.signOut();
    await h.resolveFlush(true);
    await h.resolveSignOut();
    await h.rejectClear({ code: 'ERR_CLEAR_STATE' });
    expect(h.state().notice).toEqual({ kind: 'signedOut' });
    expect(h.warnings()).toEqual([[WARNINGS.G4, 'ERR_CLEAR_STATE']]);
  });

  it('gives up on the clear after 5 s', async () => {
    const h = startGoogle();
    h.controller.signOut();
    await h.resolveFlush(true);
    await h.resolveSignOut();
    expect(h.state().busy).toBe('signOut');
    jest.advanceTimersByTime(CLEAR_CREDENTIAL_TIMEOUT_MS);
    await h.resolveClear();
    expect(h.state()).toMatchObject({ busy: null, notice: { kind: 'signedOut' } });
    expect(warnCount(h, WARNINGS.G4)).toBe(1);
    expect(h.warnings()).toEqual([[WARNINGS.G4, 'timeout']]);
  });

  it('skips the clear when the build has no native module', async () => {
    const h = startGoogle({ load: { native: null, reason: 'notInBuild' } });
    h.controller.signOut();
    await h.resolveFlush(true);
    await h.resolveSignOut();
    expect(h.order).toEqual(['flush', 'hold', 'signOut', 'reset', 'release']);
    expect(h.state().notice).toEqual({ kind: 'signedOut' });
  });

  it('waits to release until the guest controller no longer reports the old uid', async () => {
    const h = startGoogle();
    h.controller.signOut();
    await h.resolveFlush(true);
    await h.resolveSignOutBeforeAuthChange();
    expect(h.order).toEqual(['flush', 'hold', 'signOut', 'reset', 'clear']);
    expect(h.deps.releaseCloudSave).not.toHaveBeenCalled();
    h.setAuth('signedIn', 'guest');
    expect(h.deps.releaseCloudSave).not.toHaveBeenCalled();
    h.setAuth('signingIn');
    expect(h.deps.releaseCloudSave).toHaveBeenCalledTimes(1);
    h.setAuth('signedIn', 'new-guest');
    expect(h.deps.releaseCloudSave).toHaveBeenCalledTimes(1);
  });
});
