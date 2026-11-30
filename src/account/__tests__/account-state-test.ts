import {
  createAccountHarness,
  GOOGLE,
  GUEST,
  startGuest,
  WARNINGS,
  warnCount,
} from '@/account/__fixtures__/account-harness';
import { accountEmail, MAX_EMAIL_LENGTH } from '@/account/account-state';

describe('sign-in availability (Table A)', () => {
  it('starts as connecting, knowing nothing, before start', () => {
    const h = createAccountHarness();
    expect(h.state()).toEqual({
      signIn: 'connecting',
      unavailableReason: null,
      kind: 'unknown',
      email: null,
      busy: null,
      notice: null,
    });
    expect(Object.isFrozen(h.state())).toBe(true);
  });

  it('row 1: not Android is unsupportedPlatform, before anything else', () => {
    const h = startGuest({ platformOS: 'ios', webClientId: null, hasNativeFirebase: false });
    expect(h.state()).toMatchObject({
      signIn: 'unavailable',
      unavailableReason: 'unsupportedPlatform',
    });
    expect(h.deps.loadNative).not.toHaveBeenCalled();
  });

  it.each(['expoGo', 'notInBuild', 'unsupportedPlatform'] as const)(
    'row 2: no native module gives its reason, %s',
    (reason) => {
      const h = startGuest({ load: { native: null, reason }, webClientId: null });
      expect(h.state()).toMatchObject({ signIn: 'unavailable', unavailableReason: reason });
    },
  );

  it('row 2: a throwing loader counts as notInBuild', () => {
    const h = startGuest({
      load: () => {
        throw new Error('boom');
      },
    });
    expect(h.state().unavailableReason).toBe('notInBuild');
  });

  it('row 3: no valid web client ID is noClientId', () => {
    const h = startGuest({ webClientId: null, hasNativeFirebase: false });
    expect(h.state()).toMatchObject({ signIn: 'unavailable', unavailableReason: 'noClientId' });
  });

  it('row 4: no native Firebase (no google-services.json) is notConfigured', () => {
    const h = startGuest({ hasNativeFirebase: false, firebase: false });
    expect(h.state()).toMatchObject({ signIn: 'unavailable', unavailableReason: 'notConfigured' });
  });

  it('row 5: no Firebase services, or guest auth unavailable, is firebaseOff', () => {
    expect(startGuest({ firebase: false }).state().unavailableReason).toBe('firebaseOff');
    const h = startGuest({ auth: { status: 'unavailable', uid: null }, canSave: false });
    expect(h.state()).toMatchObject({ signIn: 'unavailable', unavailableReason: 'firebaseOff' });
  });

  it('row 6: local saving off is localSaveOff', () => {
    const h = startGuest({ canSave: false });
    expect(h.state()).toMatchObject({ signIn: 'unavailable', unavailableReason: 'localSaveOff' });
  });

  it.each([
    ['not signed in yet', { auth: { status: 'signingIn', uid: null } }],
    ['no current user', { user: null }],
    ['a different current user', { user: { ...GUEST, uid: 'other' } }],
  ] as const)('row 7: %s is connecting', (_name, options) => {
    expect(startGuest(options).state()).toMatchObject({
      signIn: 'connecting',
      unavailableReason: null,
      kind: 'unknown',
    });
  });

  it('row 8: otherwise available', () => {
    expect(startGuest().state()).toMatchObject({ signIn: 'available', unavailableReason: null });
  });
});

describe('rows 1 to 4 once per session, rows 5 to 8 on every change (AC-10, AC-11)', () => {
  it('works out rows 1 to 4 once and logs G1 once, with the reason', () => {
    const h = startGuest({ webClientId: null });
    h.setAuth('signedIn', 'guest');
    h.emitIdToken();
    h.setCanSave(false);
    h.controller.start();
    expect(h.deps.loadNative).toHaveBeenCalledTimes(1);
    expect(h.deps.hasNativeFirebase).not.toHaveBeenCalled();
    expect(h.warnings()).toEqual([[WARNINGS.G1, 'noClientId']]);
    expect(h.state().unavailableReason).toBe('noClientId');
  });

  it('logs nothing when sign-in is set up, even when it is connecting or off for the session', () => {
    const h = startGuest({ firebase: false });
    expect(warnCount(h, WARNINGS.G1)).toBe(0);
    expect(h.warnings()).toEqual([]);
  });

  it('re-checks on auth, ID-token and player changes', () => {
    const h = startGuest({ auth: { status: 'signingIn', uid: null } });
    expect(h.state().signIn).toBe('connecting');
    const before = h.state();
    h.setAuth('signedIn', 'guest');
    expect(h.state().signIn).toBe('available');
    expect(h.state()).not.toBe(before);
    h.setUser(GOOGLE);
    h.emitIdToken();
    expect(h.state()).toMatchObject({ kind: 'google', email: 'player@example.com' });
    h.setCanSave(false);
    expect(h.state().unavailableReason).toBe('localSaveOff');
  });

  it('keeps the same frozen object when nothing changed', () => {
    const h = startGuest();
    const before = h.state();
    h.setAuth('signedIn', 'guest');
    h.emitIdToken();
    expect(h.state()).toBe(before);
  });
});

describe('account kind and email (AC-12)', () => {
  it('is guest for an anonymous user, google with the Google provider', () => {
    expect(startGuest().state()).toMatchObject({ kind: 'guest', email: null });
    expect(startGuest({ user: GOOGLE }).state()).toMatchObject({
      kind: 'google',
      email: 'player@example.com',
    });
  });

  it('is unknown while the user is not the signed-in uid, or Firebase is off', () => {
    expect(startGuest({ user: { ...GOOGLE, uid: 'old' } }).state().kind).toBe('unknown');
    expect(startGuest({ firebase: false }).state().kind).toBe('unknown');
  });

  it('shows an email only for a Google account, 1 to 320 characters', () => {
    expect(accountEmail('guest', { ...GUEST, email: 'a@b.c' })).toBeNull();
    expect(accountEmail('google', { ...GOOGLE, email: '' })).toBeNull();
    expect(accountEmail('google', { ...GOOGLE, email: null })).toBeNull();
    const longest = `${'a'.repeat(MAX_EMAIL_LENGTH - 6)}@b.com`;
    expect(accountEmail('google', { ...GOOGLE, email: longest })).toBe(longest);
    expect(accountEmail('google', { ...GOOGLE, email: `a${longest}` })).toBeNull();
    expect(accountEmail('google', null)).toBeNull();
  });
});
