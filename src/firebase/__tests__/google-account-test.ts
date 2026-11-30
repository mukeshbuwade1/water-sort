import { type Auth } from 'firebase/auth';

import {
  deleteCurrentUser,
  describeCurrentUser,
  linkGoogle,
  reauthenticateGoogle,
  signOutCurrentUser,
  subscribeIdToken,
} from '@/firebase/google-account';

jest.mock('firebase/auth', () => ({
  deleteUser: jest.fn(),
  GoogleAuthProvider: { credential: jest.fn(), credentialFromError: jest.fn() },
  linkWithCredential: jest.fn(),
  onIdTokenChanged: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
  signInWithCredential: jest.fn(),
  signOut: jest.fn(),
}));

type AuthMocks = {
  deleteUser: jest.Mock;
  GoogleAuthProvider: { credential: jest.Mock; credentialFromError: jest.Mock };
  linkWithCredential: jest.Mock;
  onIdTokenChanged: jest.Mock;
  reauthenticateWithCredential: jest.Mock;
  signInWithCredential: jest.Mock;
  signOut: jest.Mock;
};

const sdk = jest.requireMock<AuthMocks>('firebase/auth');
const CREDENTIAL = { kind: 'credential' };
type FakeUser = {
  uid: string;
  isAnonymous: boolean;
  email: string | null;
  providerData: { providerId: string; email: string | null }[];
};
const user: FakeUser = { uid: 'u1', isAnonymous: true, email: null, providerData: [] };
const fake: { currentUser: FakeUser | null } = { currentUser: user };
const auth = fake as unknown as Auth;

beforeEach(() => {
  jest.clearAllMocks();
  fake.currentUser = user;
  user.providerData = [];
  user.email = null;
  sdk.GoogleAuthProvider.credential.mockReturnValue(CREDENTIAL);
});

describe('linkGoogle (AC-14 steps 3 and 4)', () => {
  it('links the token to the current user and resolves linked', async () => {
    sdk.linkWithCredential.mockResolvedValue({});
    await expect(linkGoogle(auth, 'id-token')).resolves.toBe('linked');
    expect(sdk.GoogleAuthProvider.credential).toHaveBeenCalledWith('id-token');
    expect(sdk.linkWithCredential).toHaveBeenCalledWith(user, CREDENTIAL);
    expect(sdk.signInWithCredential).not.toHaveBeenCalled();
  });

  it('on credential-already-in-use, signs in with the credential from the error', async () => {
    const fromError = { kind: 'fromError' };
    const error = { code: 'auth/credential-already-in-use' };
    sdk.linkWithCredential.mockRejectedValue(error);
    sdk.GoogleAuthProvider.credentialFromError.mockReturnValue(fromError);
    sdk.signInWithCredential.mockResolvedValue({});
    await expect(linkGoogle(auth, 'id-token')).resolves.toBe('switched');
    expect(sdk.GoogleAuthProvider.credentialFromError).toHaveBeenCalledWith(error);
    expect(sdk.signInWithCredential).toHaveBeenCalledWith(auth, fromError);
  });

  it('falls back to the same credential when the error carries none', async () => {
    sdk.linkWithCredential.mockRejectedValue({ code: 'auth/credential-already-in-use' });
    sdk.GoogleAuthProvider.credentialFromError.mockReturnValue(null);
    sdk.signInWithCredential.mockResolvedValue({});
    await expect(linkGoogle(auth, 'id-token')).resolves.toBe('switched');
    expect(sdk.signInWithCredential).toHaveBeenCalledWith(auth, CREDENTIAL);
  });

  it('passes any other link error through, never switching', async () => {
    const error = { code: 'auth/network-request-failed' };
    sdk.linkWithCredential.mockRejectedValue(error);
    await expect(linkGoogle(auth, 'id-token')).rejects.toBe(error);
    expect(sdk.signInWithCredential).not.toHaveBeenCalled();
  });

  it('passes a failed switch through', async () => {
    const error = { code: 'auth/user-disabled' };
    sdk.linkWithCredential.mockRejectedValue({ code: 'auth/credential-already-in-use' });
    sdk.signInWithCredential.mockRejectedValue(error);
    await expect(linkGoogle(auth, 'id-token')).rejects.toBe(error);
  });

  it('rejects with auth/no-current-user when nobody is signed in', async () => {
    fake.currentUser = null;
    await expect(linkGoogle(auth, 'id-token')).rejects.toMatchObject({
      code: 'auth/no-current-user',
    });
    expect(sdk.linkWithCredential).not.toHaveBeenCalled();
  });
});

describe('the other account calls', () => {
  it('describes the current user without a token, name or photo', () => {
    expect(describeCurrentUser(auth)).toEqual({
      uid: 'u1',
      isAnonymous: true,
      hasGoogle: false,
      email: null,
    });
    user.providerData = [{ providerId: 'google.com', email: 'g@example.com' }];
    user.email = 'user@example.com';
    expect(describeCurrentUser(auth)).toMatchObject({ hasGoogle: true, email: 'g@example.com' });
    user.providerData = [{ providerId: 'google.com', email: null }];
    expect(describeCurrentUser(auth)?.email).toBe('user@example.com');
    fake.currentUser = null;
    expect(describeCurrentUser(auth)).toBeNull();
  });

  it('re-authenticates, deletes and signs out the current user', async () => {
    sdk.reauthenticateWithCredential.mockResolvedValue({});
    sdk.deleteUser.mockResolvedValue(undefined);
    sdk.signOut.mockResolvedValue(undefined);
    await reauthenticateGoogle(auth, 'id-token');
    expect(sdk.reauthenticateWithCredential).toHaveBeenCalledWith(user, CREDENTIAL);
    await deleteCurrentUser(auth);
    expect(sdk.deleteUser).toHaveBeenCalledWith(user);
    await signOutCurrentUser(auth);
    expect(sdk.signOut).toHaveBeenCalledWith(auth);
  });

  it('calls the ID-token listener with nothing', () => {
    const unsubscribe = jest.fn();
    sdk.onIdTokenChanged.mockReturnValue(unsubscribe);
    const listener = jest.fn();
    expect(subscribeIdToken(auth, listener)).toBe(unsubscribe);
    const callback = sdk.onIdTokenChanged.mock.calls[0]?.[1] as (u: unknown) => void;
    callback(user);
    expect(listener).toHaveBeenCalledWith();
  });
});
