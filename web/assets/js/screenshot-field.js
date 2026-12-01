import { compressScreenshot } from './image.js';
import { requireElement } from './ui.js';

const ERROR_TEXT = {
  'not-image': 'Please choose an image file.',
  'too-large': 'That image is too large to send. Try a smaller screenshot or crop it first.',
  unreadable: "Couldn't read that image. Try a PNG or JPEG screenshot.",
};

/**
 * Wires the optional screenshot picker on the bug page. Returns `get()` for the compressed
 * screenshot (or null) and `isBusy()` while an image is still being shrunk.
 */
export function setUpScreenshotField(form) {
  const input = requireElement('input[name="screenshot"]', form);
  const preview = requireElement('[data-screenshot-preview]', form);
  const image = requireElement('[data-screenshot-image]', form);
  const remove = requireElement('[data-screenshot-remove]', form);
  const error = requireElement('#screenshot-error', form);

  let screenshot = null;
  let busy = false;

  const clear = () => {
    screenshot = null;
    input.value = '';
    image.removeAttribute('src');
    preview.hidden = true;
  };

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    error.textContent = '';
    screenshot = null;
    preview.hidden = true;
    if (!file) {
      return;
    }
    busy = true;
    try {
      screenshot = await compressScreenshot(file);
      image.src = screenshot.previewUrl;
      preview.hidden = false;
    } catch (caught) {
      clear();
      error.textContent = ERROR_TEXT[caught?.reason] ?? ERROR_TEXT.unreadable;
    } finally {
      busy = false;
    }
  });

  remove.addEventListener('click', () => {
    clear();
    input.focus();
  });

  return {
    get: () => screenshot,
    isBusy: () => busy,
  };
}
