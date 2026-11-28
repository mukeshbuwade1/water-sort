import AsyncStorage from '@react-native-async-storage/async-storage';

import { isValidPurchaseToken, MAX_GRANTED_TOKENS } from '@/shop/token-rules';

export { MAX_GRANTED_TOKENS } from '@/shop/token-rules';

/**
 * The purchase tokens already granted, kept on this device only so each purchase grants once.
 * Tokens are never logged, never sent to analytics and never put in the player document, so they
 * never reach cloud save.
 */
export const GRANTED_TOKENS_STORAGE_KEY = 'watersort:iap-granted-tokens';

const STORED_VERSION = 1;

/** `empty`: nothing stored; `reset`: the stored value was invalid and reads as no tokens. */
export type GrantedTokensStatus = 'ok' | 'empty' | 'reset';

export type GrantedTokensRead = { tokens: string[]; status: GrantedTokensStatus };

const RESET: GrantedTokensRead = { tokens: [], status: 'reset' };

/**
 * Reads `{ "v": 1, "tokens": [...] }`, oldest first. Invalid entries and repeats are dropped, and
 * only the newest 200 are kept.
 */
export function parseGrantedTokens(json: string | null): GrantedTokensRead {
  if (json === null) {
    return { tokens: [], status: 'empty' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return RESET;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return RESET;
  }
  const version = 'v' in parsed ? parsed.v : undefined;
  const tokens = 'tokens' in parsed ? parsed.tokens : undefined;
  if (version !== STORED_VERSION || !Array.isArray(tokens)) {
    return RESET;
  }
  const unique = [...new Set(tokens.filter(isValidPurchaseToken))];
  return { tokens: unique.slice(-MAX_GRANTED_TOKENS), status: 'ok' };
}

/** Rejects only when AsyncStorage rejects; an invalid stored value reads as `reset`. */
export async function readGrantedTokens(): Promise<GrantedTokensRead> {
  return parseGrantedTokens(await AsyncStorage.getItem(GRANTED_TOKENS_STORAGE_KEY));
}

/** Writes the whole list, oldest first. */
export function writeGrantedTokens(tokens: readonly string[]): Promise<void> {
  return AsyncStorage.setItem(
    GRANTED_TOKENS_STORAGE_KEY,
    JSON.stringify({ v: STORED_VERSION, tokens }),
  );
}
