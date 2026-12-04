/**
 * Links to the game's website (web/, on Firebase Hosting; see docs/web-pages.md). Pure: no React
 * Native or Expo, so the URLs are unit-tested.
 */

/** The website's address: the Firebase Hosting site of the game's Firebase project. */
export const WEBSITE_ORIGIN = 'https://water-sort-517af.web.app';

export type WebsitePage = 'privacy' | 'terms' | 'feedback' | 'report-bug' | 'delete-account';

/**
 * The details the website reads after `#` (web/assets/js/config.js, LAUNCH_DETAIL_KEYS); it drops
 * any other key. A test checks the two lists match.
 */
export const LINK_DETAIL_KEYS = [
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
] as const;

export type LinkDetailKey = (typeof LINK_DETAIL_KEYS)[number];
export type LinkDetails = Partial<Record<LinkDetailKey, string | number | null>>;

/** The website cuts each detail to this many characters. */
export const MAX_DETAIL_LENGTH = 100;

/** The pages that save the details with what the player sends. */
const PAGES_WITH_DETAILS: ReadonlySet<WebsitePage> = new Set([
  'feedback',
  'report-bug',
  'delete-account',
]);

/**
 * The page's URL. The feedback, bug report and delete pages get `details` after `#` (never `?`, so
 * they are not sent to the server), in the website's key order, URL-encoded and cut to 100
 * characters; empty values are left out. The privacy policy and terms never get any.
 */
export function websiteUrl(page: WebsitePage, details: LinkDetails = {}): string {
  const base = `${WEBSITE_ORIGIN}/${page}`;
  if (!PAGES_WITH_DETAILS.has(page)) {
    return base;
  }
  const parts = LINK_DETAIL_KEYS.flatMap((key) => {
    const value = details[key];
    const text = value === undefined || value === null ? '' : String(value).trim();
    return text === '' ? [] : [`${key}=${encodeURIComponent(text.slice(0, MAX_DETAIL_LENGTH))}`];
  });
  return parts.length === 0 ? base : `${base}#${parts.join('&')}`;
}
