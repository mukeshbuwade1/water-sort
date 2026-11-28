import { type PurchaseFailReasonParam } from '@/analytics/events';

/** What a store error means for the player (Table E). */
export type StoreErrorKind =
  'cancelled' | 'alreadyOwned' | 'pending' | 'network' | 'unavailable' | 'other';

/** The billing package's `ErrorCode` values that are not `other` (Table E). */
const STORE_ERROR_KINDS: ReadonlyMap<string, Exclude<StoreErrorKind, 'other'>> = new Map([
  ['user-cancelled', 'cancelled'],
  ['already-owned', 'alreadyOwned'],
  ['pending', 'pending'],
  ['deferred-payment', 'pending'],
  ['network-error', 'network'],
  ['service-disconnected', 'network'],
  ['service-timeout', 'network'],
  ['service-error', 'network'],
  ['connection-closed', 'network'],
  ['remote-error', 'network'],
  ['billing-unavailable', 'unavailable'],
  ['iap-not-available', 'unavailable'],
  ['item-unavailable', 'unavailable'],
  ['sku-not-found', 'unavailable'],
  ['feature-not-supported', 'unavailable'],
  ['not-prepared', 'unavailable'],
  ['init-connection', 'unavailable'],
  ['query-product', 'unavailable'],
]);

const PURCHASE_FAIL_REASONS = {
  cancelled: 'cancelled',
  alreadyOwned: 'already_owned',
  network: 'network',
  unavailable: 'unavailable',
  other: 'other',
} as const satisfies Record<Exclude<StoreErrorKind, 'pending'>, PurchaseFailReasonParam>;

/** The error's string `code` property, or undefined. Never its message. */
export function storeErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

/** Table E: any code not listed, and no code, is `other`. */
export function classifyStoreError(code: string | undefined): StoreErrorKind {
  return (code === undefined ? undefined : STORE_ERROR_KINDS.get(code)) ?? 'other';
}

/** The `purchase_failed` reason for a kind: `alreadyOwned` is sent as `already_owned`. */
export function purchaseFailReasonFor(
  kind: Exclude<StoreErrorKind, 'pending'>,
): PurchaseFailReasonParam {
  return PURCHASE_FAIL_REASONS[kind];
}
