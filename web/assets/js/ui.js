/** Small DOM helpers shared by the website's pages. */

export function requireElement(selector, root = document) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
}

/** Shows a message box. `kind` is 'info', 'error' or 'success'. */
export function showNotice(element, kind, message) {
  element.className = `notice notice-${kind}`;
  element.textContent = message;
  element.hidden = false;
}

export function hideNotice(element) {
  element.hidden = true;
  element.textContent = '';
}

/** Disables a button and swaps its label while work is in progress. */
export function setBusy(button, busy, busyLabel) {
  if (busy) {
    button.dataset.idleLabel = button.textContent ?? '';
    button.textContent = busyLabel;
    button.disabled = true;
    return;
  }
  button.textContent = button.dataset.idleLabel ?? button.textContent;
  button.disabled = false;
}

/** The field's error element: the id in its aria-describedby that ends in "-error". */
function errorElementFor(field) {
  const ids = (field.getAttribute('aria-describedby') ?? '').split(/\s+/);
  const errorId = ids.find((id) => id.endsWith('-error'));
  return errorId ? document.getElementById(errorId) : null;
}

/**
 * Writes each error (keyed by field name) under its field and marks the field invalid. Clears
 * fields without an error. Focuses the first invalid field.
 */
export function showFieldErrors(form, errors) {
  let firstInvalid = null;
  for (const field of form.querySelectorAll('[name][aria-describedby]')) {
    const message = errors[field.getAttribute('name') ?? ''] ?? '';
    const errorElement = errorElementFor(field);
    if (errorElement) {
      errorElement.textContent = message;
    }
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (message && !firstInvalid) {
      firstInvalid = field;
    }
  }
  const ratingError = form.querySelector('#rating-error');
  if (ratingError) {
    ratingError.textContent = errors.rating ?? '';
  }
  firstInvalid?.focus();
}

/** Keeps a "12 / 2000" counter in step with a textarea. */
export function attachCounter(textarea, counter) {
  const max = Number(textarea.getAttribute('maxlength')) || 0;
  const update = () => {
    counter.textContent = `${textarea.value.length} / ${max}`;
  };
  textarea.addEventListener('input', update);
  update();
}

/** Hides the form, shows the thank-you panel and moves focus to it. */
export function showDone(form, panel) {
  form.hidden = true;
  panel.hidden = false;
  panel.focus();
}

/** True when a hidden trap field was filled in, which only bots do. */
export function isTrapFilled(form) {
  const trap = form.querySelector('input[name="website"]');
  return Boolean(trap && trap.value.trim());
}
