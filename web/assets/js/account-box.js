import {
  errorCode,
  finishRedirectSignIn,
  isGoogleUser,
  signInWithGoogle,
  signOutVisitor,
  watchUser,
} from './firebase.js';
import { requireElement } from './ui.js';

const SIGNED_OUT_TEXT =
  "Signing in is optional. Sign in with Google if you'd like us to link this to your game account.";

/** Cancelling is not an error worth showing. */
const CANCELLED = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/redirect-cancelled-by-user',
]);

function signInErrorMessage(error) {
  return CANCELLED.has(errorCode(error))
    ? ''
    : "Couldn't sign in with Google. You can still send this without signing in.";
}

/**
 * Wires the optional "Sign in with Google" box on the feedback and bug pages.
 * `onUser(user)` runs whenever the signed-in user changes; `onError(message)` shows a problem.
 */
export function setUpAccountBox(box, { onUser, onError }) {
  const status = requireElement('[data-account-status]', box);
  const signInButton = requireElement('[data-google-sign-in]', box);
  const signOutButton = requireElement('[data-sign-out]', box);

  const render = (user) => {
    const google = isGoogleUser(user);
    status.textContent = google
      ? `Signed in as ${user.email ?? 'your Google account'}. We'll link this to your account.`
      : SIGNED_OUT_TEXT;
    signInButton.hidden = google;
    signOutButton.hidden = !google;
    onUser(user);
  };

  signInButton.addEventListener('click', async () => {
    signInButton.disabled = true;
    try {
      await signInWithGoogle();
    } catch (error) {
      const message = signInErrorMessage(error);
      if (message) {
        onError(message);
      }
    } finally {
      signInButton.disabled = false;
    }
  });

  signOutButton.addEventListener('click', () => {
    signOutVisitor().catch(() => onError("Couldn't sign out. Please reload the page."));
  });

  // If pop-ups were unavailable, sign-in went through a full-page redirect; report how it ended.
  finishRedirectSignIn().catch((error) => {
    const message = signInErrorMessage(error);
    if (message) {
      onError(message);
    }
  });

  watchUser(render).catch(() => {
    signInButton.disabled = true;
    status.textContent =
      'Sign-in is unavailable right now. You can still send this without signing in.';
  });
}
