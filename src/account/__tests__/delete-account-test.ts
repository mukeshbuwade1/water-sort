import { startGoogle, WARNINGS } from '@/account/__fixtures__/account-harness';
import { GOOGLE_TOKEN_TIMEOUT_MS } from '@/account/account-core';
import { CLOUD_FLUSH_TIMEOUT_MS } from '@/cloud-save/sync-policy';

const RECENT_LOGIN = { code: 'auth/requires-recent-login' };

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('deleteAccount: success (AC-21)', () => {
  it('holds, deletes the cloud copy, deletes the user, then resets and releases', async () => {
    const h = startGoogle();
    expect(h.controller.deleteAccount()).toBe(true);
    expect(h.state()).toMatchObject({ busy: 'delete', notice: null });
    expect(h.order).toEqual(['hold', 'deleteDoc:guest']);
    await h.resolveDeleteDoc();
    expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'deleteUser']);
    await h.resolveDeleteUser();
    expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'deleteUser', 'reset', 'release', 'clear']);
    await h.resolveClear();
    expect(h.state()).toMatchObject({ kind: 'unknown', busy: null, notice: { kind: 'deleted' } });
    expect(h.events()).toEqual([['account_deleted']]);
    expect(h.deps.announce).toHaveBeenCalledWith('Account deleted.');
    expect(h.warnings()).toEqual([]);
  });

  it('re-authenticates with Google on requires-recent-login, then deletes again', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser(RECENT_LOGIN);
    expect(h.native.getGoogleIdToken).toHaveBeenCalledWith('123-abc.apps.googleusercontent.com');
    await h.resolveToken('fresh-token');
    expect(h.firebase.reauthenticateGoogle).toHaveBeenCalledWith('fresh-token');
    expect(h.firebase.deleteCurrentUser).toHaveBeenCalledTimes(1);
    await h.resolveReauth();
    expect(h.firebase.deleteCurrentUser).toHaveBeenCalledTimes(2);
    expect(h.deps.resetPlayerData).not.toHaveBeenCalled();
    await h.resolveDeleteUser();
    await h.resolveClear();
    expect(h.state().notice).toEqual({ kind: 'deleted' });
    expect(h.order.slice(-3)).toEqual(['reset', 'release', 'clear']);
  });
});

describe('deleteAccount: aborts (AC-21 step 5)', () => {
  it('a re-authentication cancel releases with rewrite and shows no notice', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser(RECENT_LOGIN);
    await h.rejectToken({ code: 'ERR_CANCELLED' });
    expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'deleteUser', 'release:rewrite']);
    expect(h.state()).toMatchObject({ kind: 'google', busy: null, notice: null });
    expect(h.warnings()).toEqual([]);
    expect(h.events()).toEqual([]);
    expect(h.deps.resetPlayerData).not.toHaveBeenCalled();
  });

  it('a different Google account at re-authentication is wrong_account', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser(RECENT_LOGIN);
    await h.resolveToken();
    await h.rejectReauth({ code: 'auth/user-mismatch' });
    expect(h.state()).toMatchObject({
      busy: null,
      notice: { kind: 'deleteFailed', reason: 'wrong_account' },
    });
    expect(h.order.at(-1)).toBe('release:rewrite');
    expect(h.warnings()).toEqual([[WARNINGS.G3, 'auth/user-mismatch']]);
  });

  it('a cloud-copy delete with no answer in 15 s is network, and rewrites the copy', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    jest.advanceTimersByTime(CLOUD_FLUSH_TIMEOUT_MS);
    await h.resolveDeleteDoc();
    expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'release:rewrite']);
    expect(h.state()).toMatchObject({
      busy: null,
      notice: { kind: 'deleteFailed', reason: 'network' },
    });
    expect(h.warnings()).toEqual([[WARNINGS.G3, 'timeout']]);
    expect(h.firebase.deleteCurrentUser).not.toHaveBeenCalled();
  });

  it.each([
    [{ code: 'permission-denied' }, 'other'],
    [{ code: 'unavailable' }, 'network'],
    [{ code: 'auth/operation-not-allowed' }, 'other'],
  ] as const)('a cloud-copy delete rejecting with %p is %s', async (error, reason) => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.rejectDeleteDoc(error);
    expect(h.state().notice).toEqual({ kind: 'deleteFailed', reason });
    expect(h.order.at(-1)).toBe('release:rewrite');
  });

  it('a deleteUser failure other than requires-recent-login aborts with its reason', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser({ code: 'auth/internal-error' });
    expect(h.state().notice).toEqual({ kind: 'deleteFailed', reason: 'other' });
    expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'deleteUser', 'release:rewrite']);
    expect(h.firebase.checkCurrentUser).not.toHaveBeenCalled();
    expect(h.native.getGoogleIdToken).not.toHaveBeenCalled();
  });

  it('no Credential Manager answer in time, or no account, is network or other', async () => {
    const timedOut = startGoogle();
    timedOut.controller.deleteAccount();
    await timedOut.resolveDeleteDoc();
    await timedOut.rejectDeleteUser(RECENT_LOGIN);
    jest.advanceTimersByTime(GOOGLE_TOKEN_TIMEOUT_MS);
    await timedOut.resolveToken();
    // A network-type failure asks the server first; the account is still there.
    await timedOut.resolveCheckUser('exists');
    expect(timedOut.state().notice).toEqual({ kind: 'deleteFailed', reason: 'network' });
    expect(timedOut.order.at(-1)).toBe('release:rewrite');

    const noAccount = startGoogle();
    noAccount.controller.deleteAccount();
    await noAccount.resolveDeleteDoc();
    await noAccount.rejectDeleteUser(RECENT_LOGIN);
    await noAccount.rejectToken({ code: 'ERR_NO_CREDENTIAL' });
    expect(noAccount.state().notice).toEqual({ kind: 'deleteFailed', reason: 'other' });
  });

  it('without the native module, re-authentication aborts with other', async () => {
    const h = startGoogle({ load: { native: null, reason: 'expoGo' } });
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser(RECENT_LOGIN);
    expect(h.state().notice).toEqual({ kind: 'deleteFailed', reason: 'other' });
    expect(h.order.at(-1)).toBe('release:rewrite');
  });
});

describe('deleteAccount: a lost answer to the user delete', () => {
  it.each([[{ code: 'auth/network-request-failed' }], [{ code: 'timeout' }]] as const)(
    'after %p, asks the server, and rewrites the copy when the account still exists',
    async (error) => {
      const h = startGoogle();
      h.controller.deleteAccount();
      await h.resolveDeleteDoc();
      await h.rejectDeleteUser(error);
      expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'deleteUser', 'checkUser']);
      expect(h.state().busy).toBe('delete');
      await h.resolveCheckUser('exists');
      expect(h.order.at(-1)).toBe('release:rewrite');
      expect(h.state()).toMatchObject({
        kind: 'google',
        busy: null,
        notice: { kind: 'deleteFailed', reason: 'network' },
      });
      expect(h.deps.resetPlayerData).not.toHaveBeenCalled();
    },
  );

  it('completes the delete when the server says the account is gone', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser({ code: 'auth/network-request-failed' });
    await h.resolveCheckUser('gone');
    expect(h.order.at(-1)).toBe('signOut');
    await h.resolveSignOut();
    expect(h.order.slice(-3)).toEqual(['reset', 'release', 'clear']);
    expect(h.order).not.toContain('release:rewrite');
    await h.resolveClear();
    expect(h.state()).toMatchObject({ busy: null, notice: { kind: 'deleted' } });
    expect(h.events()).toEqual([['account_deleted']]);
    expect(h.warnings()).toEqual([]);
  });

  it('completes the delete without asking when Firebase already says the user is gone', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser({ code: 'auth/user-token-expired' });
    expect(h.firebase.checkCurrentUser).not.toHaveBeenCalled();
    await h.resolveSignOut();
    await h.resolveClear();
    expect(h.state().notice).toEqual({ kind: 'deleted' });
    expect(h.order).not.toContain('release:rewrite');
  });

  it('keeps cloud save held when the server cannot be asked, so nothing is re-uploaded', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser({ code: 'auth/network-request-failed' });
    jest.advanceTimersByTime(CLOUD_FLUSH_TIMEOUT_MS);
    await h.resolveCheckUser('exists');
    expect(h.order).toEqual(['hold', 'deleteDoc:guest', 'deleteUser', 'checkUser']);
    expect(h.deps.releaseCloudSave).not.toHaveBeenCalled();
    expect(h.state()).toMatchObject({
      busy: null,
      notice: { kind: 'deleteFailed', reason: 'network' },
    });
    expect(h.warnings()).toEqual([[WARNINGS.G3, 'auth/network-request-failed']]);
  });

  it('an unknown answer from the server also keeps it held', async () => {
    const h = startGoogle();
    h.controller.deleteAccount();
    await h.resolveDeleteDoc();
    await h.rejectDeleteUser({ code: 'auth/network-request-failed' });
    await h.resolveCheckUser('unknown');
    expect(h.deps.releaseCloudSave).not.toHaveBeenCalled();
    expect(h.state().notice).toEqual({ kind: 'deleteFailed', reason: 'network' });
  });
});
