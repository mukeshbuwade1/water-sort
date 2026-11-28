/**
 * The Shop's developer warnings (Table W). Each is logged at most once per app session, with a
 * detail that is only a reason, an error code, `timeout`, `false`, a verdict reason or product ids:
 * never a purchase token, an order id, a price, an error object or a raw error message.
 */
export const SHOP_WARNINGS = {
  /** SH1: no billing module; detail: `expoGo`, `unsupportedPlatform` or `loadFailed`. */
  unavailable:
    'Purchases are off in this build (Expo Go, not Android, or the billing module failed to load), so every Shop item shows as unavailable.',
  /** SH2: `initConnection()` failed; detail: the error code, `false`, `timeout` or `unknown`. */
  connectFailed:
    'Could not connect to Google Play Billing; Shop items show as unavailable until the Shop is shown again.',
  /** SH3: products missing; detail: the error code, `timeout`, or the missing ids comma-separated. */
  productsMissing:
    'Some Shop products could not be loaded from Google Play, so they show as unavailable.',
  /** SH4: reading the granted tokens failed; detail: `read`. */
  recordsReadFailed:
    'Saved purchase records could not be read, so purchases are off until the Shop is shown again.',
  /** SH5: the stored granted tokens were invalid; detail: `parse`. */
  recordsReset: 'Saved purchase records were invalid and were reset.',
  /** SH6: writing a granted token failed; detail: `write`. */
  recordWriteFailed:
    'A purchase record could not be saved, so the purchase was not granted; it will be retried.',
  /** SH7: `finishTransaction` failed or timed out; detail: the error code, `timeout` or `unknown`. */
  finishFailed:
    'A purchase could not be finished with Google Play; it will be retried the next time the Shop is shown.',
  /** SH8: a purchase was ignored; detail: `unknownProduct`, `notPurchased`, `missingToken` or `wrongPackage`. */
  purchaseIgnored: 'Google Play reported a purchase the game cannot use; it was ignored.',
  /** SH9: the reconcile's `getAvailablePurchases` failed; detail: the error code, `timeout` or `unknown`. */
  reconcileFailed:
    'Could not check Google Play for unfinished purchases; it will be retried the next time the Shop is shown.',
} as const;

export type ShopWarning = keyof typeof SHOP_WARNINGS;

const MAX_CODE_LENGTH = 64;

/** The error's string `code`, cut to 64 characters, else `unknown`. */
export function warningCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error;
    if (typeof code === 'string' && code.length > 0) {
      return code.slice(0, MAX_CODE_LENGTH);
    }
  }
  return 'unknown';
}
