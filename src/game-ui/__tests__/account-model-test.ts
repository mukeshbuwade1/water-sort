import {
  accountConfirmContent,
  accountNoticeText,
  emailAccessibilityLabel,
  SIGN_IN_CONNECTING_TEXT,
  SIGN_IN_PITCH_TEXT,
  SIGN_IN_PROMPT_SUCCESS_TEXT,
  SIGN_IN_UNAVAILABLE_TEXT,
  signInFailureText,
  signInNoteText,
  SIGNING_IN_LABEL,
  RATE_PROMPT_BODY_TEXT,
} from '@/game-ui/account-model';

describe('account texts (Table T)', () => {
  it('has the notes and pop-up texts', () => {
    expect(SIGN_IN_UNAVAILABLE_TEXT).toBe("Google sign-in isn't available in this version.");
    expect(SIGN_IN_CONNECTING_TEXT).toBe('Not connected yet. Try again in a moment.');
    expect(SIGN_IN_PITCH_TEXT).toBe(
      'Sign in with Google to keep your progress safe and play on another phone.',
    );
    expect(SIGN_IN_PROMPT_SUCCESS_TEXT).toBe(
      "You're signed in. Your progress is saved to your Google account.",
    );
    expect(SIGNING_IN_LABEL).toBe('SIGNING IN…');
    expect(RATE_PROMPT_BODY_TEXT).toBe('Take a moment to rate Water Sort on Google Play.');
    expect(emailAccessibilityLabel('a@b.c')).toBe('Signed in as a@b.c');
  });

  it('shows U1 while unavailable, U2 while connecting, nothing when available', () => {
    expect(signInNoteText('unavailable')).toBe(SIGN_IN_UNAVAILABLE_TEXT);
    expect(signInNoteText('connecting')).toBe(SIGN_IN_CONNECTING_TEXT);
    expect(signInNoteText('available')).toBeNull();
  });

  it('has the SIGN OUT and DELETE ACCOUNT confirm panels', () => {
    expect(accountConfirmContent('signOut')).toEqual({
      title: 'SIGN OUT',
      body: 'Your progress stays in your Google account and comes back when you sign in again. This phone will start over as a new guest.',
      note: null,
      confirmLabel: 'SIGN OUT',
      confirmBusyLabel: 'SIGNING OUT…',
      confirmAccessibilityLabel: 'Sign out',
      successText: "You're signed out. Sign in again any time to get your progress back.",
    });
    expect(accountConfirmContent('delete')).toEqual({
      title: 'DELETE ACCOUNT',
      body: "This permanently deletes your account and all your saved progress: levels, stars and coins. This can't be undone.",
      note: 'No Ads bought on Google Play can be restored from the Shop.',
      confirmLabel: 'DELETE',
      confirmBusyLabel: 'DELETING…',
      confirmAccessibilityLabel: 'Delete account',
      successText: 'Your account and progress were deleted.',
    });
  });
});

describe('account notices (Table M)', () => {
  it.each([
    [
      { kind: 'signInFailed', reason: 'network', placement: 'prompt' },
      'No connection. Check your internet and try again.',
    ],
    [
      { kind: 'signInFailed', reason: 'no_account', placement: 'prompt' },
      "No Google account found. Add one in your phone's settings.",
    ],
    [
      { kind: 'signInFailed', reason: 'unavailable', placement: 'prompt' },
      "Sign-in didn't work. Try again later.",
    ],
    [
      { kind: 'signInFailed', reason: 'other', placement: 'prompt' },
      "Sign-in didn't work. Try again later.",
    ],
    [{ kind: 'signedIn', result: 'linked', placement: 'prompt' }, null],
    [
      { kind: 'signOutFailed' },
      "Couldn't save your progress to your account first. Check your connection and try again.",
    ],
    [{ kind: 'signedOut' }, "You're signed out. Sign in again any time to get your progress back."],
    [{ kind: 'deleteFailed', reason: 'network' }, 'No connection. Your account was not deleted.'],
    [
      { kind: 'deleteFailed', reason: 'wrong_account' },
      "That's a different Google account. Your account was not deleted.",
    ],
    [{ kind: 'deleteFailed', reason: 'other' }, "Couldn't delete your account. Try again later."],
    [{ kind: 'deleted' }, 'Your account and progress were deleted.'],
  ] as const)('%p shows %p', (notice, text) => {
    expect(accountNoticeText(notice)).toBe(text);
  });

  it('shows a sign-in failure only where that sign-in started', () => {
    const notice = { kind: 'signInFailed', reason: 'network', placement: 'settings' } as const;
    expect(signInFailureText(notice, 'settings')).toBe(accountNoticeText(notice));
    expect(signInFailureText(notice, 'profile')).toBeNull();
    expect(signInFailureText({ kind: 'signedOut' }, 'settings')).toBeNull();
    expect(signInFailureText(null, 'prompt')).toBeNull();
  });
});
