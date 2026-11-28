/** At most this many granted tokens are kept; adding one past the cap drops the oldest. */
export const MAX_GRANTED_TOKENS = 200;

/** Longest purchase token the Shop accepts. */
export const MAX_PURCHASE_TOKEN_LENGTH = 4096;

/** A non-empty string of at most 4096 characters. */
export function isValidPurchaseToken(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_PURCHASE_TOKEN_LENGTH;
}
