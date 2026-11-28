import { ANDROID_PACKAGE_NAME, isShopProductId } from '@/constants/shop';
import { isValidPurchaseToken } from '@/shop/token-rules';
import { type StorePurchase } from '@/shop/types';

export type PurchaseVerdict =
  | { ok: true }
  | { ok: false; reason: 'unknownProduct' | 'notPurchased' | 'missingToken' | 'wrongPackage' };

/**
 * Decides whether a purchase may be granted. It runs before anything is granted, recorded or
 * finished, and again before No Ads is re-applied for a token granted before. A purchase it rejects
 * is never finished, so Google refunds it after 3 days.
 *
 * This is the seam for plan feature 18 (server verification, `docs/launch-todo.md` section 7):
 * its body is replaced with a call to the verifying Cloud Function, without changing callers,
 * which is why it is `async`. The server must also confirm the token was bought as the reported
 * product, since the stored tokens do not record it. For now it checks on the device only, in this
 * order: a Shop product, purchased (not pending), a valid purchase token, and this app's package (or
 * none reported).
 */
export async function verifyPurchase(purchase: StorePurchase): Promise<PurchaseVerdict> {
  if (!isShopProductId(purchase.productId)) {
    return { ok: false, reason: 'unknownProduct' };
  }
  if (purchase.purchaseState !== 'purchased') {
    return { ok: false, reason: 'notPurchased' };
  }
  if (!isValidPurchaseToken(purchase.purchaseToken)) {
    return { ok: false, reason: 'missingToken' };
  }
  if (purchase.packageName !== null && purchase.packageName !== ANDROID_PACKAGE_NAME) {
    return { ok: false, reason: 'wrongPackage' };
  }
  return { ok: true };
}
