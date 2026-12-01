import { LIMITS } from './config.js';

const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Each try shrinks more, until the encoded image fits in one Firestore document. */
const ATTEMPTS = Object.freeze([
  { maxSide: 1440, quality: 0.75 },
  { maxSide: 1280, quality: 0.65 },
  { maxSide: 1080, quality: 0.55 },
  { maxSide: 900, quality: 0.5 },
  { maxSide: 720, quality: 0.45 },
]);

export class ScreenshotError extends Error {
  /** @param {'not-image' | 'too-large' | 'unreadable'} reason */
  constructor(reason) {
    super(`Screenshot ${reason}`);
    this.name = 'ScreenshotError';
    this.reason = reason;
  }
}

/** Scales width × height down (never up) so the longer side is at most `maxSide`. */
export function fitWithin(width, height, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height, 1));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Splits "data:image/webp;base64,AAAA" into { mimeType: 'image/webp', data: 'AAAA' }. */
export function splitDataUrl(dataUrl) {
  const match = /^data:([^;,]+);base64,(.*)$/.exec(dataUrl);
  return match ? { mimeType: match[1], data: match[2] } : { mimeType: '', data: '' };
}

function encode(bitmap, size, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new ScreenshotError('unreadable');
  }
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  // WebP is smallest. Browsers that can't write it return PNG, so fall back to JPEG.
  const webp = canvas.toDataURL('image/webp', quality);
  return splitDataUrl(webp).mimeType === 'image/webp'
    ? webp
    : canvas.toDataURL('image/jpeg', quality);
}

/**
 * Shrinks a picked image to a WebP or JPEG small enough to store in Firestore.
 * Resolves to { mimeType, data (base64), width, height, previewUrl }.
 */
export async function compressScreenshot(file, maxChars = LIMITS.screenshotMaxChars) {
  if (!file.type.startsWith('image/')) {
    throw new ScreenshotError('not-image');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new ScreenshotError('too-large');
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ScreenshotError('unreadable');
  }
  try {
    for (const attempt of ATTEMPTS) {
      const size = fitWithin(bitmap.width, bitmap.height, attempt.maxSide);
      const previewUrl = encode(bitmap, size, attempt.quality);
      const { mimeType, data } = splitDataUrl(previewUrl);
      if (data.length <= maxChars) {
        return { mimeType, data, ...size, previewUrl };
      }
    }
  } finally {
    bitmap.close();
  }
  throw new ScreenshotError('too-large');
}
