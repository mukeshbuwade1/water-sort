import {
  deleteAccount,
  describeDeleteError,
  discardNewAccount,
  findSavedGame,
} from '../deletion.js';
import {
  errorCode,
  finishRedirectSignIn,
  signInWithGoogleRedirect,
  signOutVisitor,
} from '../firebase.js';
import { readLaunchDetails } from '../metadata.js';
import { describeSendError, sendDeletionRequest } from '../reports.js';
import {
  hideNotice,
  isTrapFilled,
  requireElement,
  setBusy,
  showDone,
  showFieldErrors,
  showNotice,
} from '../ui.js';
import { validateDeletionRequest } from '../validate.js';

const launch = readLaunchDetails();

// ---- Google-linked accounts: sign in, confirm, delete

const notice = requireElement('[data-delete-notice]');
const steps = {
  start: requireElement('[data-step="start"]'),
  confirm: requireElement('[data-step="confirm"]'),
  done: requireElement('[data-step="done"]'),
};
const signInButton = requireElement('[data-delete-sign-in]');
const confirmCheck = requireElement('[data-delete-check]');
const confirmButton = requireElement('[data-delete-confirm]');
const cancelButton = requireElement('[data-delete-cancel]');
const noSaveNotice = requireElement('[data-no-save]');

let signedInUser = null;

function showStep(name) {
  for (const [key, element] of Object.entries(steps)) {
    element.hidden = key !== name;
  }
  if (name === 'done') {
    steps.done.focus();
  }
}

function renderSummary(user, savedGame) {
  requireElement('[data-summary-email]').textContent = user.email ?? 'Google account';
  requireElement('[data-summary-name]').textContent = savedGame?.displayName || '—';
  requireElement('[data-summary-level]').textContent =
    savedGame?.currentLevel == null ? '—' : String(savedGame.currentLevel);
  noSaveNotice.hidden = savedGame !== null;
  confirmCheck.checked = false;
  confirmButton.disabled = true;
}

const SIGN_IN_FAILED = "Couldn't sign in with Google. Please try again.";

/** After Google sign-in: show the account to delete, or explain there is none. */
async function handleSignedIn({ user, isNewUser }) {
  const savedGame = await findSavedGame(user);
  if (savedGame === null && isNewUser) {
    // This Google account was never used in the game; signing in just created an empty account.
    await discardNewAccount(user).catch(() => signOutVisitor());
    showNotice(
      notice,
      'info',
      "That Google account isn't linked to a game account, so there's nothing to delete. Try the Google account you use in the game, or see the guest section below.",
    );
    return;
  }
  signedInUser = user;
  renderSummary(user, savedGame);
  showStep('confirm');
}

/** Full-page sign-in: works in every browser, including in-app ones that can't open pop-ups. */
async function handleSignIn() {
  hideNotice(notice);
  setBusy(signInButton, true, 'Opening Google…');
  try {
    await signInWithGoogleRedirect();
  } catch (error) {
    console.warn('Could not start Google sign-in', error);
    showNotice(notice, 'error', SIGN_IN_FAILED);
    setBusy(signInButton, false);
  }
}

/** Picks up where the page left off when Google sends the visitor back. */
async function resumeAfterRedirect() {
  try {
    const result = await finishRedirectSignIn();
    if (result) {
      await handleSignedIn(result);
    }
  } catch (error) {
    if (errorCode(error) !== 'auth/redirect-cancelled-by-user') {
      console.warn('Google sign-in did not finish', error);
      showNotice(notice, 'error', SIGN_IN_FAILED);
    }
  }
}

async function handleDelete() {
  if (!signedInUser || !confirmCheck.checked) {
    return;
  }
  hideNotice(notice);
  setBusy(confirmButton, true, 'Deleting…');
  try {
    await deleteAccount(signedInUser);
    signedInUser = null;
    showStep('done');
  } catch (error) {
    console.warn('Could not delete the account', error);
    showNotice(notice, 'error', describeDeleteError(error));
    if (errorCode(error) === 'auth/requires-recent-login') {
      signedInUser = null;
      await signOutVisitor().catch(() => undefined);
      showStep('start');
    }
  } finally {
    setBusy(confirmButton, false);
    confirmButton.disabled = !confirmCheck.checked;
  }
}

async function handleCancel() {
  signedInUser = null;
  hideNotice(notice);
  await signOutVisitor().catch(() => undefined);
  showStep('start');
}

signInButton.addEventListener('click', handleSignIn);
resumeAfterRedirect();
confirmButton.addEventListener('click', handleDelete);
cancelButton.addEventListener('click', handleCancel);
confirmCheck.addEventListener('change', () => {
  confirmButton.disabled = !confirmCheck.checked;
});

// ---- Guests: request deletion by player ID

const guestForm = requireElement('[data-guest-form]');
const guestNotice = requireElement('[data-guest-notice]', guestForm);
const guestSubmit = requireElement('button[type="submit"]', guestForm);
const guestDone = requireElement('[data-guest-done]');

if (launch.pid) {
  requireElement('input[name="playerId"]', guestForm).value = launch.pid;
}

async function handleGuestSubmit(event) {
  event.preventDefault();
  hideNotice(guestNotice);
  if (isTrapFilled(guestForm)) {
    showDone(guestForm, guestDone);
    return;
  }
  const data = new FormData(guestForm);
  const { values, errors } = validateDeletionRequest({
    playerId: data.get('playerId'),
    email: data.get('email'),
    reason: data.get('reason'),
  });
  showFieldErrors(guestForm, errors);
  if (Object.keys(errors).length > 0) {
    return;
  }

  setBusy(guestSubmit, true, 'Sending…');
  try {
    await sendDeletionRequest({ values, launch });
    showDone(guestForm, guestDone);
  } catch (error) {
    console.warn('Could not send the deletion request', error);
    showNotice(guestNotice, 'error', describeSendError(error));
  } finally {
    setBusy(guestSubmit, false);
  }
}

guestForm.addEventListener('submit', handleGuestSubmit);
