import {
  codedError,
  connect,
  createHarness,
  deferred,
  flush,
  loggedParams,
  purchased,
} from '@/shop/__fixtures__/shop-harness';

const SH6 =
  'A purchase record could not be saved, so the purchase was not granted; it will be retried.';
const SH7 =
  'A purchase could not be finished with Google Play; it will be retried the next time the Shop is shown.';
const SH8 = 'Google Play reported a purchase the game cannot use; it was ignored.';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('granting exactly once (AC-13 to AC-15)', () => {
  it('grants a token delivered twice by the listener once, and finishes it both times', async () => {
    const harness = createHarness();
    await connect(harness);
    const purchase = purchased('coins_500', 'token-1');
    harness.native.emitPurchase(purchase);
    harness.native.emitPurchase(purchase);
    await flush();

    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
    expect(harness.verify).toHaveBeenCalledTimes(1);
    expect(harness.native.finishTransaction.mock.calls).toEqual([
      [purchase, true],
      [purchase, true],
    ]);
    expect(loggedParams(harness, 'purchase_completed')).toEqual([{ product: 'coins_500' }]);
    expect(harness.storedTokens()).toEqual(['token-1']);
    expect(harness.controller.getState().notice).toEqual({
      kind: 'granted',
      productId: 'coins_500',
      coins: 500,
    });
  });

  it('grants a token from the listener and the reconcile at the same time once', async () => {
    const harness = createHarness();
    await connect(harness);
    const purchase = purchased('coins_2500', 'token-2');
    harness.native.getAvailablePurchases.mockResolvedValue([purchase]);
    harness.native.emitPurchase(purchase);
    harness.controller.focus();
    await flush();

    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(2);
    expect(harness.grantCoins.mock.calls).toEqual([[2500]]);
    expect(loggedParams(harness, 'purchase_completed')).toHaveLength(1);
  });

  it('after a restart, only finishes a token granted before', async () => {
    const first = createHarness();
    await connect(first);
    const purchase = purchased('coins_1200', 'token-3');
    first.native.finishTransaction.mockRejectedValueOnce(codedError('service-disconnected'));
    first.native.emitPurchase(purchase);
    await flush();
    expect(first.grantCoins.mock.calls).toEqual([[1200]]);

    const second = createHarness({ storedTokens: first.storedTokens() });
    second.native.getAvailablePurchases.mockResolvedValue([purchase]);
    await connect(second);
    expect(second.grantCoins).not.toHaveBeenCalled();
    expect(second.verify).not.toHaveBeenCalled();
    expect(second.logEvent).not.toHaveBeenCalled();
    expect(second.native.finishTransaction.mock.calls).toEqual([[purchase, true]]);
    expect(second.controller.getState().notice).toBeNull();
  });

  it('grants and finishes nothing when the token cannot be recorded, and retries later', async () => {
    const harness = createHarness();
    await connect(harness);
    const purchase = purchased('coins_500', 'token-4');
    harness.writeGrantedTokens.mockRejectedValueOnce(new Error('disk full'));
    harness.native.emitPurchase(purchase);
    await flush();

    expect(harness.grantCoins).not.toHaveBeenCalled();
    expect(harness.savePlayer).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(harness.warn.mock.calls).toEqual([[SH6, 'write']]);
    expect(loggedParams(harness, 'purchase_failed')).toEqual([
      { product: 'coins_500', reason: 'other' },
    ]);
    expect(harness.controller.getState().notice).toEqual({ kind: 'error', error: 'other' });

    harness.native.emitPurchase(purchase);
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
    expect(harness.storedTokens()).toEqual(['token-4']);
  });
});

describe('verification, unusable purchases, order and the token cap (AC-14, AC-17)', () => {
  it('grants and finishes nothing when verification fails', async () => {
    const harness = createHarness();
    await connect(harness);
    harness.native.emitPurchase(purchased('coins_500', 'token-5', { packageName: 'com.other' }));
    await flush();
    expect(harness.grantCoins).not.toHaveBeenCalled();
    expect(harness.writeGrantedTokens).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(loggedParams(harness, 'purchase_failed')).toEqual([
      { product: 'coins_500', reason: 'verification' },
    ]);
    expect(harness.controller.getState().notice).toEqual({ kind: 'error', error: 'verification' });
    expect(harness.warn).not.toHaveBeenCalled();
  });

  it('only warns SH8 for a reconcile purchase that fails verification', async () => {
    const harness = createHarness();
    harness.native.getAvailablePurchases.mockResolvedValue([
      purchased('no_ads', 'token-6', { packageName: 'com.other' }),
    ]);
    await connect(harness);
    expect(harness.grantNoAds).not.toHaveBeenCalled();
    expect(harness.logEvent).not.toHaveBeenCalled();
    expect(harness.controller.getState().notice).toBeNull();
    expect(harness.warn.mock.calls).toEqual([[SH8, 'wrongPackage']]);
  });

  it.each([
    [purchased('coins_9999', 'token-7'), 'unknownProduct'],
    [purchased('coins_500', 'token-8', { purchaseState: 'unknown' }), 'notPurchased'],
  ] as const)('ignores an unusable purchase with SH8 (%#)', async (purchase, detail) => {
    const harness = createHarness();
    await connect(harness);
    harness.native.emitPurchase(purchase);
    await flush();
    expect(harness.verify).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(harness.warn.mock.calls).toEqual([[SH8, detail]]);
  });

  it('finishes only after the token write and the player save resolve', async () => {
    const harness = createHarness();
    await connect(harness);
    const write = deferred<void>();
    const save = deferred<void>();
    harness.writeGrantedTokens.mockReturnValueOnce(write.promise);
    harness.savePlayer.mockReturnValueOnce(save.promise);
    harness.native.emitPurchase(purchased('coins_500', 'token-9'));
    await flush();
    expect(harness.grantCoins).not.toHaveBeenCalled();

    write.resolve();
    await flush();
    expect(harness.grantCoins).toHaveBeenCalledTimes(1);
    expect(harness.savePlayer).toHaveBeenCalledTimes(1);
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();

    save.resolve();
    await flush();
    expect(harness.native.finishTransaction).toHaveBeenCalledTimes(1);
  });

  it('keeps at most 200 tokens, dropping the oldest', async () => {
    const stored = Array.from({ length: 200 }, (_, index) => `old-${index}`);
    const harness = createHarness({ storedTokens: stored });
    await connect(harness);
    harness.native.emitPurchase(purchased('coins_500', 'newest'));
    await flush();
    expect(harness.storedTokens()).toHaveLength(200);
    expect(harness.storedTokens()[0]).toBe('old-1');
    expect(harness.storedTokens()[199]).toBe('newest');
  });
});

describe('consumable and non-consumable (AC-16, AC-20)', () => {
  it.each([
    [1, 2500],
    [3, 7500],
    [0, 2500],
    [1.5, 2500],
  ])('consumes a coin pack bought with quantity %p for %p coins', async (quantity, coins) => {
    const harness = createHarness();
    await connect(harness);
    const purchase = purchased('coins_2500', 'token-q', { quantity });
    harness.native.emitPurchase(purchase);
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[coins]]);
    expect(harness.native.finishTransaction.mock.calls).toEqual([[purchase, true]]);
    expect(harness.controller.getState().notice).toEqual({
      kind: 'granted',
      productId: 'coins_2500',
      coins,
    });
  });

  it('acknowledges No Ads and turns it on', async () => {
    const harness = createHarness();
    await connect(harness);
    const purchase = purchased('no_ads', 'token-n');
    harness.native.emitPurchase(purchase);
    await flush();
    expect(harness.grantNoAds).toHaveBeenCalledTimes(1);
    expect(harness.player.noAds).toBe(true);
    expect(harness.grantCoins).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction.mock.calls).toEqual([[purchase, false]]);
    expect(loggedParams(harness, 'purchase_completed')).toEqual([{ product: 'no_ads' }]);
    expect(harness.controller.getState().notice).toEqual({
      kind: 'granted',
      productId: 'no_ads',
      coins: 0,
    });
  });

  it('does not acknowledge an acknowledged No Ads again, and logs nothing for it', async () => {
    const harness = createHarness();
    harness.native.getAvailablePurchases.mockResolvedValue([
      purchased('no_ads', 'token-a', { isAcknowledged: true }),
    ]);
    await connect(harness);
    expect(harness.grantNoAds).toHaveBeenCalledTimes(1);
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(harness.logEvent).not.toHaveBeenCalled();
    expect(harness.controller.getState().notice).toBeNull();
  });

  it('warns SH7 on a failed finish, and the next reconcile finishes it without a second grant', async () => {
    const harness = createHarness();
    await connect(harness);
    const purchase = purchased('coins_6500', 'token-f');
    harness.native.finishTransaction.mockRejectedValueOnce(codedError('service-timeout'));
    harness.native.emitPurchase(purchase);
    await flush();
    expect(harness.warn.mock.calls).toEqual([[SH7, 'service-timeout']]);
    expect(harness.controller.getState().notice).toMatchObject({ kind: 'granted' });

    harness.controller.dismissNotice();
    harness.native.getAvailablePurchases.mockResolvedValue([purchase]);
    harness.controller.focus();
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[6500]]);
    expect(harness.native.finishTransaction).toHaveBeenCalledTimes(2);
    expect(loggedParams(harness, 'purchase_completed')).toHaveLength(1);
    expect(harness.controller.getState().notice).toBeNull();
  });
});
