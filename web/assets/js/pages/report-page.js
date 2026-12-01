// The feedback page and the bug page share this script. The form's data-report-type says which.
import { setUpAccountBox } from '../account-box.js';
import { isGoogleUser } from '../firebase.js';
import { readLaunchDetails } from '../metadata.js';
import { describeSendError, sendReport } from '../reports.js';
import { setUpScreenshotField } from '../screenshot-field.js';
import {
  attachCounter,
  hideNotice,
  isTrapFilled,
  requireElement,
  setBusy,
  showDone,
  showFieldErrors,
  showNotice,
} from '../ui.js';
import { validateReport } from '../validate.js';

/** People take a few seconds to write; a send faster than this is asked to wait. */
const MIN_FILL_MS = 3000;

const form = requireElement('[data-report-form]');
const type = form.dataset.reportType === 'bug' ? 'bug' : 'feedback';
const notice = requireElement('[data-form-notice]', form);
const submitButton = requireElement('button[type="submit"]', form);
const emailInput = requireElement('input[name="email"]', form);
const thanks = requireElement('[data-thanks]');
const launch = readLaunchDetails();
const openedAt = Date.now();
const screenshotField = type === 'bug' ? setUpScreenshotField(form) : null;

attachCounter(
  requireElement('textarea[name="message"]', form),
  requireElement('[data-counter-for="message"]', form),
);

setUpAccountBox(requireElement('[data-account-box]'), {
  onUser: (user) => {
    if (isGoogleUser(user) && user.email && !emailInput.value) {
      emailInput.value = user.email;
    }
  },
  onError: (message) => showNotice(notice, 'error', message),
});

function readFields() {
  const data = new FormData(form);
  return {
    category: data.get('category'),
    message: data.get('message'),
    email: data.get('email'),
    rating: data.get('rating') ?? '',
  };
}

async function handleSubmit(event) {
  event.preventDefault();
  hideNotice(notice);
  if (isTrapFilled(form)) {
    // Only bots fill the hidden field. Pretend it worked and send nothing.
    showDone(form, thanks);
    return;
  }
  if (Date.now() - openedAt < MIN_FILL_MS) {
    showNotice(notice, 'info', 'That was quick! Check your message, then send it again.');
    return;
  }
  if (screenshotField?.isBusy()) {
    showNotice(notice, 'info', 'Still preparing your screenshot. Try again in a second.');
    return;
  }

  const { values, errors } = validateReport(type, readFields());
  showFieldErrors(form, errors);
  if (Object.keys(errors).length > 0) {
    return;
  }

  setBusy(submitButton, true, 'Sending…');
  try {
    await sendReport({ type, values, launch, screenshot: screenshotField?.get() ?? null });
    showDone(form, thanks);
  } catch (error) {
    console.warn('Could not send the report', error);
    showNotice(notice, 'error', describeSendError(error));
  } finally {
    setBusy(submitButton, false);
  }
}

form.addEventListener('submit', handleSubmit);
