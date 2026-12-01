/**
 * Settings shared by the website's scripts. firestore.rules repeats LIMITS and the category lists;
 * __tests__/web/config-test.js fails if the two drift apart.
 */

/** Firebase JS SDK version loaded from Google's CDN. Keep it equal to the app's `firebase` package. */
export const FIREBASE_SDK_VERSION = '13.4.0';

/**
 * reCAPTCHA Enterprise site key for Firebase App Check. Empty means App Check is off.
 * See docs/web-pages.md, "Turn on App Check".
 */
export const APP_CHECK_SITE_KEY = '';

export const LIMITS = Object.freeze({
  messageMin: 10,
  messageMax: 2000,
  emailMax: 254,
  detailMax: 100,
  userAgentMax: 400,
  playerIdMax: 128,
  reasonMax: 500,
  screenshotMaxChars: 700000,
  screenshotMaxSide: 4096,
  sendIntervalSeconds: 60,
});

export const FEEDBACK_CATEGORIES = Object.freeze(['idea', 'praise', 'problem', 'other']);

export const BUG_CATEGORIES = Object.freeze([
  'gameplay',
  'visuals',
  'sound',
  'ads',
  'purchases',
  'account',
  'crash',
  'other',
]);

/**
 * Details the app may put after `#` in a link to the feedback, bug or delete page. Anything else
 * in the link is ignored. See docs/web-pages.md, "Linking from the app".
 */
export const LAUNCH_DETAIL_KEYS = Object.freeze([
  'pid',
  'appVersion',
  'build',
  'os',
  'osVersion',
  'device',
  'network',
  'locale',
  'level',
  'screen',
]);

/** A Firebase user ID, as the app passes it in `pid`. */
export const PLAYER_ID_PATTERN = /^[A-Za-z0-9]{10,128}$/;
