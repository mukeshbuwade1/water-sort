import { type logEvent } from '@/analytics/analytics';
import {
  COIN_PACKS,
  isCoinPackId,
  isConsumableProduct,
  isShopProductId,
  NO_ADS_PRODUCT_ID,
  type ShopProductId,
} from '@/constants/shop';
import { MAX_COINS } from '@/player/coins';
import { type GrantedTokenSet } from '@/shop/granted-token-set';
import { callWithTimeout, type Timers } from '@/shop/store-calls';
import { type NativeStoreIap, type ShopNotice, type StorePurchase } from '@/shop/types';
import { type PurchaseVerdict } from '@/shop/verify-purchase';
import { type ShopWarning, warningCode } from '@/shop/warnings';

/** Where a purchase came from: the purchase event, the silent reconcile, or RESTORE PURCHASES. */
export type PurchaseSource = 'listener' | 'reconcile' | 'restore';

/**
 * - `granted`: granted for the first time now.
 * - `alreadyGranted`: its token was granted before; only re-applied (No Ads, once verified again)
 *   and finished.
 * - `pending`, `ignored` (not a usable purchase) and `failed` (not verified or not recorded).
 */
export type PurchaseResult = 'granted' | 'alreadyGranted' | 'pending' | 'ignored' | 'failed';

export type PurchaseJob = Readonly<{
  purchase: StorePurchase;
  source: PurchaseSource;
  /** Listener only: the event was for the product whose purchase sheet was open. */
  inFlight: boolean;
}>;

/** What a job may touch. The Shop-state hooks do nothing once the Shop has closed. */
export type PurchaseContext = Readonly<{
  native: NativeStoreIap;
  tokens: GrantedTokenSet;
  addPending: (id: ShopProductId, showNotice: boolean) => void;
  removePending: (id: ShopProductId) => void;
  setNotice: (notice: ShopNotice) => void;
  warn: (warning: ShopWarning, detail: string) => void;
}>;

export type PurchaseDeps = Timers & {
  verify: (purchase: StorePurchase) => Promise<PurchaseVerdict>;
  writeGrantedTokens: (tokens: readonly string[]) => Promise<void>;
  grantCoins: (amount: number) => void;
  grantNoAds: () => void;
  /** Saves the player document now; never rejects. */
  savePlayer: () => Promise<void>;
  logEvent: typeof logEvent;
};

type Rejection = Extract<PurchaseVerdict, { ok: false }>['reason'] | 'unknown';

/** The purchase's quantity when it is a safe integer of at least 1, else 1. */
function quantityOf(purchase: StorePurchase): number {
  const { quantity } = purchase;
  return Number.isSafeInteger(quantity) && quantity >= 1 ? quantity : 1;
}

/** An acknowledged No Ads is an earlier purchase coming back: no completed event and no notice. */
function isOwnedNoAds(id: ShopProductId, purchase: StorePurchase): boolean {
  return id === NO_ADS_PRODUCT_ID && purchase.isAcknowledged === true;
}

async function savePlayer(deps: PurchaseDeps): Promise<void> {
  try {
    await deps.savePlayer();
  } catch {
    // savePlayerNow never rejects; a failing save is already warned by the player store.
  }
}

/** AC-16: returns the coins added (0 for No Ads). A capped balance still counts as granted. */
function grant(id: ShopProductId, purchase: StorePurchase, deps: PurchaseDeps): number {
  if (!isCoinPackId(id)) {
    deps.grantNoAds();
    return 0;
  }
  const coins = Math.min(COIN_PACKS[id].coins * quantityOf(purchase), MAX_COINS);
  deps.grantCoins(coins);
  return coins;
}

/**
 * AC-20: consume a coin pack, acknowledge No Ads unless it already is. A failure, or no answer
 * within `STORE_TIMEOUT_MS`, warns SH7, so a call that never settles cannot stall the purchase
 * queue; the purchase stays unfinished and the next reconcile finishes it.
 */
async function finish(
  id: ShopProductId,
  purchase: StorePurchase,
  context: PurchaseContext,
  deps: PurchaseDeps,
): Promise<void> {
  const isConsumable = isConsumableProduct(id);
  if (!isConsumable && purchase.isAcknowledged === true) {
    return;
  }
  try {
    const result = await callWithTimeout(
      () => context.native.finishTransaction(purchase, isConsumable),
      deps,
    );
    if (result.timedOut) {
      context.warn('finishFailed', 'timeout');
    }
  } catch (error: unknown) {
    context.warn('finishFailed', warningCode(error));
  }
}

async function verdictFor(purchase: StorePurchase, deps: PurchaseDeps): Promise<Rejection | null> {
  try {
    const verdict = await deps.verify(purchase);
    return verdict.ok ? null : verdict.reason;
  } catch {
    return 'unknown';
  }
}

/** AC-14 step 6's failure: the purchase stays unfinished, so Google refunds it after 3 days. */
function reportRejected(
  job: PurchaseJob,
  id: ShopProductId,
  rejection: Rejection,
  { context, deps }: { context: PurchaseContext; deps: PurchaseDeps },
): void {
  if (job.source !== 'listener') {
    context.warn('purchaseIgnored', rejection);
    return;
  }
  deps.logEvent('purchase_failed', { product: id, reason: 'verification' });
  context.setNotice({ kind: 'error', error: 'verification' });
}

/**
 * AC-15: no coins, no event, no notice, then the finish runs. No Ads is re-applied only after the
 * purchase is verified again: the stored tokens do not say which product each was for, so a token
 * granted for a coin pack and reported again as No Ads must not unlock No Ads without the check
 * (which a server check from plan feature 18 makes binding). A rejected one is not finished.
 */
async function reapply(
  job: PurchaseJob,
  id: ShopProductId,
  context: PurchaseContext,
  deps: PurchaseDeps,
): Promise<PurchaseResult> {
  const { purchase } = job;
  if (id === NO_ADS_PRODUCT_ID) {
    const rejection = await verdictFor(purchase, deps);
    if (rejection !== null) {
      reportRejected(job, id, rejection, { context, deps });
      return 'failed';
    }
    deps.grantNoAds();
    await savePlayer(deps);
  }
  await finish(id, purchase, context, deps);
  return 'alreadyGranted';
}

/** AC-14 steps 6 to 12, for a token not granted before. */
async function grantNew(
  job: PurchaseJob,
  id: ShopProductId,
  context: PurchaseContext,
  deps: PurchaseDeps,
): Promise<PurchaseResult> {
  const { purchase } = job;
  const token = purchase.purchaseToken;
  const rejection = await verdictFor(purchase, deps);
  if (rejection !== null || token === null) {
    reportRejected(job, id, rejection ?? 'missingToken', { context, deps });
    return 'failed';
  }
  try {
    await context.tokens.record(token, deps.writeGrantedTokens);
  } catch {
    context.warn('recordWriteFailed', 'write');
    if (job.source === 'listener') {
      deps.logEvent('purchase_failed', { product: id, reason: 'other' });
      context.setNotice({ kind: 'error', error: 'other' });
    }
    return 'failed';
  }
  const coins = grant(id, purchase, deps);
  await savePlayer(deps);
  if (!isOwnedNoAds(id, purchase)) {
    deps.logEvent('purchase_completed', { product: id });
    context.setNotice({ kind: 'granted', productId: id, coins });
  }
  await finish(id, purchase, context, deps);
  return 'granted';
}

/**
 * Runs AC-14's steps for one purchase. The token is recorded before anything is granted, and the
 * player document is saved before the purchase is finished, so no purchase can grant twice.
 */
export async function processPurchase(
  job: PurchaseJob,
  context: PurchaseContext,
  deps: PurchaseDeps,
): Promise<PurchaseResult> {
  const { purchase } = job;
  const id = purchase.productId;
  if (!isShopProductId(id)) {
    context.warn('purchaseIgnored', 'unknownProduct');
    return 'ignored';
  }
  if (purchase.purchaseState === 'pending') {
    context.addPending(id, job.source === 'listener' && job.inFlight);
    return 'pending';
  }
  if (purchase.purchaseState !== 'purchased') {
    context.warn('purchaseIgnored', 'notPurchased');
    return 'ignored';
  }
  context.removePending(id);
  const token = purchase.purchaseToken;
  if (token !== null && context.tokens.has(token)) {
    return reapply(job, id, context, deps);
  }
  return grantNew(job, id, context, deps);
}
