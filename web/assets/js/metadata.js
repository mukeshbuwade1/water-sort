import { LAUNCH_DETAIL_KEYS, LIMITS } from './config.js';

const STORAGE_KEY = 'water-sort:launch-details';
const ALLOWED_KEYS = new Set(LAUNCH_DETAIL_KEYS);

/**
 * Keeps printable characters only and stops at `max` UTF-16 code units without splitting a
 * character, so the value always fits the matching Firestore rule.
 */
export function cleanDetail(raw, max = LIMITS.detailMax) {
  let result = '';
  for (const char of String(raw).trim()) {
    const code = char.codePointAt(0) ?? 0;
    const printable = code >= 32 && code !== 127;
    if (printable && result.length + char.length <= max) {
      result += char;
    }
  }
  return result.trim();
}

/**
 * Turns "#appVersion=1.4.0&device=Pixel%208" into { appVersion: '1.4.0', device: 'Pixel 8' }.
 * Unknown keys, empty values and repeated keys are dropped.
 */
export function parseLaunchDetails(hash) {
  const params = new URLSearchParams(String(hash ?? '').replace(/^#/, ''));
  const details = {};
  for (const [key, raw] of params) {
    if (ALLOWED_KEYS.has(key) && !(key in details)) {
      const value = cleanDetail(raw);
      if (value) {
        details[key] = value;
      }
    }
  }
  return details;
}

function saveDetails(storage, details) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(details));
  } catch {
    // Storage can be off (private mode); the details then last for this page only.
  }
}

function loadDetails(storage) {
  try {
    const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}');
    return saved !== null && typeof saved === 'object'
      ? parseLaunchDetails(new URLSearchParams(saved).toString())
      : {};
  } catch {
    return {};
  }
}

/**
 * Reads the details the app put after `#`, then removes them from the address bar so they are not
 * shown, bookmarked or shared. They are kept for this browser tab, so moving between the feedback,
 * bug and delete pages keeps them.
 */
export function readLaunchDetails(win = window) {
  const fromLink = parseLaunchDetails(win.location.hash);
  if (Object.keys(fromLink).length === 0) {
    return loadDetails(win.sessionStorage);
  }
  win.history.replaceState(null, '', `${win.location.pathname}${win.location.search}`);
  saveDetails(win.sessionStorage, fromLink);
  return fromLink;
}
