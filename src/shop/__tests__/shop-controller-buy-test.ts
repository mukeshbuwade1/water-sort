import {
  codedError,
  connect,
  createHarness,
  flush,
  loggedParams,
  purchased,
  type ShopHarness,
} from '@/shop/__fixtures__/shop-harness';
import { PURCHASE_LOCK_TIMEOUT_MS } from '@/shop/shop-controller';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function readyHarness(options: { noAds?: boolean } = {}): Promise<ShopHarness> {
  const harness = createHarness(options);
  await connect(harness);
  return harness;
}

describe('starting a purchase (AC-11, AC-12)', () => {
  it('opens the purchase sheet once, logs purchase_started and locks every buy', async () => {
    const harness = await readyHarness();
    expect(harness.controller.buy('coins_1200')).toBe(true);
    expect(harness.controller.buy('coins_1200')).toBe(false);
    expect(harness.controller.buy('coins_500')).toBe(false);
    await flush();

    expect(harness.native.requestPurchase.mock.calls).toEqual([['coins_1200']]);
    expect(harness.logEvent.mock.calls).toEqual([['purchase_started', { product: 'coins_1200' }]]);
    expect(harness.controller.getState().purchasing).toBe('coins_1200');
  });

  it('refuses before the store is ready', () => {
    const harness = createHarness();
    expect(harness.controller.buy('coins_500')).toBe(false);
    harness.controller.focus();
    expect(harness.controller.buy('coins_500')).toBe(false);
    expect(harness.logEvent).not.toHaveBeenCalled();
  });

  it('refuses No Ads when the player already has it', async () => {
    const harness = await readyHarness({ noAds: true });
    expect(harness.controller.buy('no_ads')).toBe(false);
    expect(harness.controller.buy('coins_500')).toBe(true);
  });

  it('refuses while restoring', async () => {
    const harness = await readyHarness();
    harness.native.getAvailablePurchases.mockReturnValue(new Promise(() => undefined));
    harness.controller.restore();
    expect(harness.controller.getState().restoring).toBe(true);
    expect(harness.controller.buy('coins_500')).toBe(false);
  });

  it('releases the lock silently after 120 s, and still processes a late purchase', async () => {
    const harness = await readyHarness();
    harness.controller.buy('coins_500');
    jest.advanceTimersByTime(PURCHASE_LOCK_TIMEOUT_MS - 1);
    expect(harness.controller.getState().purchasing).toBe('coins_500');
    jest.advanceTimersByTime(1);
    expect(harness.controller.getState().purchasing).toBeNull();
    expect(harness.controller.getState().notice).toBeNull();
    expect(harness.logEvent).toHaveBeenCalledTimes(1);
    expect(harness.warn).not.toHaveBeenCalled();

    harness.native.emitPurchase(purchased('coins_500', 'late'));
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
  });

  it('releases the lock on the purchase event, and logs purchase_completed', async () => {
    const harness = await readyHarness();
    harness.controller.buy('coins_6500');
    harness.native.emitPurchase(purchased('coins_6500', 'token'));
    expect(harness.controller.getState().purchasing).toBeNull();
    await flush();
    expect(harness.logEvent.mock.calls).toEqual([
      ['purchase_started', { product: 'coins_6500' }],
      ['purchase_completed', { product: 'coins_6500' }],
    ]);
  });

  it('clears the lock on close', async () => {
    const harness = await readyHarness();
    harness.controller.buy('coins_500');
    harness.controller.close();
    expect(harness.controller.getState().purchasing).toBeNull();
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe('purchase errors (AC-22 to AC-24, Table E)', () => {
  it('is silent on a cancel, apart from purchase_failed cancelled', async () => {
    const harness = await readyHarness();
    harness.controller.buy('coins_500');
    harness.native.emitError('user-cancelled');
    expect(harness.controller.getState()).toMatchObject({ purchasing: null, notice: null });
    expect(loggedParams(harness, 'purchase_failed')).toEqual([
      { product: 'coins_500', reason: 'cancelled' },
    ]);
    expect(harness.controller.buy('coins_500')).toBe(true);
  });

  it.each([
    ['network-error', 'network'],
    ['service-disconnected', 'network'],
    ['item-unavailable', 'unavailable'],
    ['billing-unavailable', 'unavailable'],
    ['developer-error', 'other'],
    [undefined, 'other'],
  ] as const)('shows the error notice for %p (%p)', async (code, kind) => {
    const harness = await readyHarness();
    harness.controller.buy('no_ads');
    harness.native.emitError(code);
    expect(harness.controller.getState().notice).toEqual({ kind: 'error', error: kind });
    expect(loggedParams(harness, 'purchase_failed')).toEqual([{ product: 'no_ads', reason: kind }]);
  });

  it('starts a reconcile on already-owned, which re-applies the owned item', async () => {
    const harness = await readyHarness();
    harness.controller.buy('no_ads');
    harness.native.getAvailablePurchases.mockResolvedValue([
      purchased('no_ads', 'owned', { isAcknowledged: true }),
    ]);
    harness.native.emitError('already-owned');
    await flush();
    expect(loggedParams(harness, 'purchase_failed')).toEqual([
      { product: 'no_ads', reason: 'already_owned' },
    ]);
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(2);
    expect(harness.player.noAds).toBe(true);
    expect(harness.controller.getState().notice).toBeNull();
  });

  it.each(['pending', 'deferred-payment'])('marks the product pending on %p', async (code) => {
    const harness = await readyHarness();
    harness.controller.buy('coins_2500');
    harness.native.emitError(code);
    expect(harness.controller.getState()).toMatchObject({
      purchasing: null,
      pending: ['coins_2500'],
      notice: { kind: 'pending', productId: 'coins_2500' },
    });
    expect(loggedParams(harness, 'purchase_failed')).toEqual([]);
  });

  it('handles the requestPurchase rejection as an error, and the error event after it is ignored', async () => {
    const harness = await readyHarness();
    harness.native.requestPurchase.mockRejectedValueOnce(codedError('network-error'));
    harness.controller.buy('coins_500');
    await flush();
    harness.native.emitError('network-error');
    expect(loggedParams(harness, 'purchase_failed')).toEqual([
      { product: 'coins_500', reason: 'network' },
    ]);
    expect(harness.controller.getState().notice).toEqual({ kind: 'error', error: 'network' });
  });

  it('ignores the requestPurchase rejection after the error event', async () => {
    const harness = await readyHarness();
    let rejectRequest: (error: unknown) => void = () => undefined;
    harness.native.requestPurchase.mockReturnValueOnce(
      new Promise<void>((_resolve, reject) => {
        rejectRequest = reject;
      }),
    );
    harness.controller.buy('coins_500');
    harness.native.emitError('user-cancelled');
    rejectRequest(codedError('user-cancelled'));
    await flush();
    expect(loggedParams(harness, 'purchase_failed')).toHaveLength(1);
  });

  it('ignores a stray error event', async () => {
    const harness = await readyHarness();
    harness.native.emitError('network-error');
    expect(harness.controller.getState().notice).toBeNull();
    expect(harness.logEvent).not.toHaveBeenCalled();
    expect(harness.warn).not.toHaveBeenCalled();
  });

  it('never lets a throwing store call reach the caller', async () => {
    const harness = await readyHarness();
    harness.native.requestPurchase.mockImplementationOnce(() => {
      throw codedError('not-prepared');
    });
    expect(harness.controller.buy('coins_500')).toBe(true);
    await flush();
    expect(harness.controller.getState().notice).toEqual({ kind: 'error', error: 'unavailable' });
  });
});
