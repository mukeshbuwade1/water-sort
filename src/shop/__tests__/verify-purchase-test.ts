import { purchased } from '@/shop/__fixtures__/shop-harness';
import { verifyPurchase } from '@/shop/verify-purchase';

describe('verifyPurchase (AC-18)', () => {
  it('accepts a purchased Shop product of this app with a valid token', async () => {
    await expect(verifyPurchase(purchased('coins_500', 'token'))).resolves.toEqual({ ok: true });
    await expect(
      verifyPurchase(purchased('no_ads', 'x'.repeat(4096), { packageName: null })),
    ).resolves.toEqual({ ok: true });
  });

  it.each([
    [purchased('gems_100', 'token'), 'unknownProduct'],
    [purchased('coins_500', 'token', { purchaseState: 'pending' }), 'notPurchased'],
    [purchased('coins_500', 'token', { purchaseState: 'unknown' }), 'notPurchased'],
    [purchased('coins_500', 'token', { purchaseToken: null }), 'missingToken'],
    [purchased('coins_500', ''), 'missingToken'],
    [purchased('coins_500', 'x'.repeat(4097)), 'missingToken'],
    [purchased('coins_500', 'token', { packageName: 'com.other.game' }), 'wrongPackage'],
  ] as const)('rejects case %# as %p', async (purchase, reason) => {
    await expect(verifyPurchase(purchase)).resolves.toEqual({ ok: false, reason });
  });

  it('checks in order: product, state, token, package', async () => {
    await expect(
      verifyPurchase(
        purchased('gems', '', { purchaseState: 'pending', packageName: 'com.other.game' }),
      ),
    ).resolves.toEqual({ ok: false, reason: 'unknownProduct' });
    await expect(
      verifyPurchase(
        purchased('no_ads', '', { purchaseState: 'pending', packageName: 'com.other.game' }),
      ),
    ).resolves.toEqual({ ok: false, reason: 'notPurchased' });
    await expect(
      verifyPurchase(purchased('no_ads', '', { packageName: 'com.other.game' })),
    ).resolves.toEqual({ ok: false, reason: 'missingToken' });
  });
});
