import {
  codedError,
  connect,
  createHarness,
  deferred,
  flush,
  loggedParams,
  pendingPurchase,
  purchased,
  type ShopHarness,
} from '@/shop/__fixtures__/shop-harness';
import { INITIAL_SHOP_STATE } from '@/shop/shop-store';
import { STORE_TIMEOUT_MS } from '@/shop/store-calls';

const SH9 =
  'Could not check Google Play for unfinished purchases; it will be retried the next time the Shop is shown.';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function readyHarness(): Promise<ShopHarness> {
  const harness = createHarness();
  await connect(harness);
  return harness;
}

describe('pending purchases (AC-21)', () => {
  it('marks an in-flight pending purchase, then grants it when it completes', async () => {
    const harness = await readyHarness();
    harness.controller.buy('coins_1200');
    harness.native.emitPurchase(pendingPurchase('coins_1200', 'slow'));
    await flush();
    expect(harness.controller.getState()).toMatchObject({
      purchasing: null,
      pending: ['coins_1200'],
      notice: { kind: 'pending', productId: 'coins_1200' },
    });
    expect(harness.grantCoins).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(harness.writeGrantedTokens).not.toHaveBeenCalled();
    expect(harness.logEvent.mock.calls).toEqual([['purchase_started', { product: 'coins_1200' }]]);
    expect(harness.controller.buy('coins_1200')).toBe(false);

    harness.native.emitPurchase(purchased('coins_1200', 'slow'));
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[1200]]);
    expect(harness.controller.getState().pending).toEqual([]);
    expect(harness.controller.getState().notice).toEqual({
      kind: 'granted',
      productId: 'coins_1200',
      coins: 1200,
    });
  });

  it('marks reconciled pending purchases silently, in catalogue order, and clears them on close', async () => {
    const harness = createHarness();
    harness.native.getAvailablePurchases.mockResolvedValue([
      pendingPurchase('no_ads', 'p1'),
      pendingPurchase('coins_500', 'p2'),
      pendingPurchase('no_ads', 'p1'),
    ]);
    await connect(harness);
    expect(harness.controller.getState().pending).toEqual(['coins_500', 'no_ads']);
    expect(harness.controller.getState().notice).toBeNull();

    harness.native.getAvailablePurchases.mockResolvedValue([purchased('no_ads', 'p1')]);
    harness.controller.focus();
    await flush();
    expect(harness.controller.getState().pending).toEqual(['coins_500']);
    expect(harness.player.noAds).toBe(true);

    harness.controller.close();
    expect(harness.controller.getState().pending).toEqual([]);
  });
});

describe('RESTORE PURCHASES (AC-25, AC-26)', () => {
  it('restores No Ads, with no analytics for an acknowledged one', async () => {
    const harness = await readyHarness();
    harness.native.getAvailablePurchases.mockResolvedValue([
      purchased('no_ads', 'owned', { isAcknowledged: true }),
    ]);
    harness.controller.restore();
    expect(harness.controller.getState().restoring).toBe(true);
    await flush();
    expect(harness.controller.getState()).toMatchObject({
      restoring: false,
      notice: { kind: 'restored' },
    });
    expect(harness.player.noAds).toBe(true);
    expect(harness.logEvent).not.toHaveBeenCalled();
  });

  it('restores No Ads that was already granted on this device', async () => {
    const harness = createHarness({ storedTokens: ['owned'] });
    await connect(harness);
    harness.native.getAvailablePurchases.mockResolvedValue([
      purchased('no_ads', 'owned', { isAcknowledged: true }),
    ]);
    harness.controller.restore();
    await flush();
    expect(harness.controller.getState().notice).toEqual({ kind: 'restored' });
    expect(harness.grantNoAds).toHaveBeenCalledTimes(1);
    expect(harness.savePlayer).toHaveBeenCalledTimes(1);
  });

  it('counts an unfinished coin pack granted during the restore, replacing its notice', async () => {
    const harness = await readyHarness();
    harness.native.getAvailablePurchases.mockResolvedValue([purchased('coins_500', 'unfinished')]);
    harness.controller.restore();
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
    expect(harness.controller.getState().notice).toEqual({ kind: 'restored' });
  });

  it.each([
    ['no purchases', []],
    ['only a pending one', [pendingPurchase('coins_500', 'p')]],
  ] as const)('has nothing to restore with %s', async (_case, purchases) => {
    const harness = await readyHarness();
    harness.native.getAvailablePurchases.mockResolvedValue(purchases);
    harness.controller.restore();
    await flush();
    expect(harness.controller.getState()).toMatchObject({
      restoring: false,
      notice: { kind: 'nothingToRestore' },
    });
  });

  it.each([
    ['rejects', () => Promise.reject(codedError('service-error'))],
    ['times out', () => new Promise<never>(() => undefined)],
  ] as const)('fails when listing the purchases %s', async (_case, list) => {
    const harness = await readyHarness();
    harness.native.getAvailablePurchases.mockImplementationOnce(list);
    harness.controller.restore();
    await flush();
    jest.advanceTimersByTime(STORE_TIMEOUT_MS);
    await flush();
    expect(harness.controller.getState()).toMatchObject({
      restoring: false,
      notice: { kind: 'restoreFailed' },
    });
    expect(harness.warn).not.toHaveBeenCalled();
    expect(harness.logEvent).not.toHaveBeenCalled();
  });

  it('does nothing while restoring or buying', async () => {
    const harness = await readyHarness();
    harness.controller.buy('coins_500');
    harness.controller.restore();
    expect(harness.controller.getState().restoring).toBe(false);
    harness.native.emitError('user-cancelled');

    harness.native.getAvailablePurchases.mockReturnValue(new Promise(() => undefined));
    harness.controller.restore();
    harness.controller.restore();
    await flush();
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(2);
  });
});

describe('the reconcile (AC-27)', () => {
  it('warns SH9 on a failure and nothing else', async () => {
    const harness = createHarness();
    harness.native.getAvailablePurchases.mockRejectedValueOnce(codedError('service-error'));
    await connect(harness);
    expect(harness.warn.mock.calls).toEqual([[SH9, 'service-error']]);
    expect(harness.controller.getState().notice).toBeNull();
    expect(harness.controller.getState().connection).toBe('ready');
  });

  it('is skipped while another reconcile runs', async () => {
    const harness = createHarness();
    harness.native.getAvailablePurchases.mockReturnValue(new Promise(() => undefined));
    await connect(harness);
    harness.controller.focus();
    harness.controller.focus();
    await flush();
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(STORE_TIMEOUT_MS);
    await flush();
    expect(harness.warn.mock.calls).toEqual([[SH9, 'timeout']]);
    harness.controller.focus();
    await flush();
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(2);
  });

  it('grants an unfinished purchase silently, apart from its notice and completed event', async () => {
    const harness = createHarness();
    harness.native.getAvailablePurchases.mockResolvedValue([purchased('coins_500', 'u')]);
    await connect(harness);
    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
    expect(loggedParams(harness, 'purchase_completed')).toEqual([{ product: 'coins_500' }]);
    expect(loggedParams(harness, 'purchase_failed')).toEqual([]);
  });

  it('drops queued purchases after a close', async () => {
    const harness = await readyHarness();
    harness.native.emitPurchase(purchased('coins_500', 'a'));
    harness.native.emitPurchase(purchased('coins_1200', 'b'));
    harness.controller.close();
    await flush();
    expect(harness.grantCoins).not.toHaveBeenCalled();
  });

  it('lets a started purchase finish after a close, leaving the Shop state alone', async () => {
    const harness = await readyHarness();
    const write = deferred<void>();
    harness.writeGrantedTokens.mockReturnValueOnce(write.promise);
    harness.native.emitPurchase(purchased('coins_500', 'started'));
    await flush();
    harness.controller.close();
    write.resolve();
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
    expect(harness.native.finishTransaction).toHaveBeenCalledTimes(1);
    expect(harness.controller.getState()).toBe(INITIAL_SHOP_STATE);
  });
});
