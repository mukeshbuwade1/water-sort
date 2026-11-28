import {
  codedError,
  connect,
  createHarness,
  deferred,
  flush,
  type ShopHarness,
  TEST_PRICES,
} from '@/shop/__fixtures__/shop-harness';
import { loadStoreIap } from '@/shop/load-store-iap';
import { INITIAL_SHOP_STATE } from '@/shop/shop-store';
import { STORE_TIMEOUT_MS } from '@/shop/store-calls';
import { type StoreIapLoad } from '@/shop/types';
import { SHOP_WARNINGS } from '@/shop/warnings';

const SH1 =
  'Purchases are off in this build (Expo Go, not Android, or the billing module failed to load), so every Shop item shows as unavailable.';
const SH2 =
  'Could not connect to Google Play Billing; Shop items show as unavailable until the Shop is shown again.';
const SH3 = 'Some Shop products could not be loaded from Google Play, so they show as unavailable.';
const SH4 =
  'Saved purchase records could not be read, so purchases are off until the Shop is shown again.';
const SH5 = 'Saved purchase records were invalid and were reset.';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

/** buyProduct refuses every product, and restore calls nothing. */
async function expectInert(harness: ShopHarness): Promise<void> {
  for (const id of ['coins_500', 'coins_6500', 'no_ads'] as const) {
    expect(harness.controller.buy(id)).toBe(false);
  }
  harness.controller.restore();
  await flush();
  expect(harness.native.requestPurchase).not.toHaveBeenCalled();
  expect(harness.native.getAvailablePurchases).not.toHaveBeenCalled();
  expect(harness.logEvent).not.toHaveBeenCalled();
}

describe('the Shop warnings (Table W)', () => {
  it('uses the exact messages', () => {
    expect(SHOP_WARNINGS.unavailable).toBe(SH1);
    expect(SHOP_WARNINGS.connectFailed).toBe(SH2);
    expect(SHOP_WARNINGS.productsMissing).toBe(SH3);
    expect(SHOP_WARNINGS.recordsReadFailed).toBe(SH4);
    expect(SHOP_WARNINGS.recordsReset).toBe(SH5);
  });
});

describe('no billing module (AC-5, AC-7 step 1)', () => {
  it('is unsupportedPlatform outside Android', () => {
    expect(loadStoreIap()).toEqual({ native: null, reason: 'unsupportedPlatform' });
  });

  it.each([
    ['expoGo', (): StoreIapLoad => ({ native: null, reason: 'expoGo' })],
    ['unsupportedPlatform', (): StoreIapLoad => ({ native: null, reason: 'unsupportedPlatform' })],
    [
      'loadFailed',
      (): StoreIapLoad => {
        throw new Error('native module missing');
      },
    ],
  ] as const)('is unsupported with SH1 once (%p), never retried', async (reason, load) => {
    const harness = createHarness({ load });
    expect(harness.load).not.toHaveBeenCalled();
    await connect(harness);
    harness.controller.focus();
    harness.controller.focus();
    await flush();

    expect(harness.load).toHaveBeenCalledTimes(1);
    expect(harness.controller.getState().connection).toBe('unavailable');
    expect(harness.controller.getState().unavailableReason).toBe('unsupported');
    expect(harness.warn.mock.calls).toEqual([[SH1, reason]]);
    expect(harness.readGrantedTokens).not.toHaveBeenCalled();
    await expectInert(harness);
  });
});

describe('connecting (AC-7)', () => {
  it('creates nothing native until the first focus', async () => {
    const harness = createHarness();
    await flush();
    expect(harness.load).not.toHaveBeenCalled();
    expect(harness.controller.getState()).toBe(INITIAL_SHOP_STATE);
  });

  it('reads the tokens and adds the listeners before connecting, then loads every price', async () => {
    const harness = createHarness();
    const init = deferred<boolean>();
    harness.native.initConnection.mockReturnValue(init.promise);
    harness.controller.focus();
    expect(harness.controller.getState().connection).toBe('connecting');
    await flush();
    expect(harness.readGrantedTokens).toHaveBeenCalledTimes(1);
    expect(harness.native.purchaseListeners.size).toBe(1);
    expect(harness.native.errorListeners.size).toBe(1);
    expect(harness.native.initConnection).toHaveBeenCalledWith();
    harness.controller.focus();
    await flush();
    expect(harness.native.initConnection).toHaveBeenCalledTimes(1);

    init.resolve(true);
    await flush();
    expect(harness.native.fetchProducts).toHaveBeenCalledWith([
      'coins_500',
      'coins_1200',
      'coins_2500',
      'coins_6500',
      'no_ads',
    ]);
    expect(harness.controller.getState()).toMatchObject({
      connection: 'ready',
      unavailableReason: null,
      prices: TEST_PRICES,
    });
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(1);
    expect(harness.warn).not.toHaveBeenCalled();
  });

  it.each([
    ['a rejection', () => Promise.reject(codedError('billing-unavailable')), 'billing-unavailable'],
    ['false', () => Promise.resolve(false), 'false'],
    ['a timeout', () => new Promise<boolean>(() => undefined), 'timeout'],
  ] as const)(
    'is a store error after %s, and the next focus retries',
    async (_case, init, detail) => {
      const harness = createHarness();
      harness.native.initConnection.mockImplementationOnce(init);
      harness.controller.focus();
      await flush();
      jest.advanceTimersByTime(STORE_TIMEOUT_MS);
      await flush();

      expect(harness.controller.getState().connection).toBe('unavailable');
      expect(harness.controller.getState().unavailableReason).toBe('storeError');
      expect(harness.warn.mock.calls).toEqual([[SH2, detail]]);
      expect(harness.native.purchaseListeners.size).toBe(0);
      expect(harness.native.errorListeners.size).toBe(0);
      expect(harness.native.endConnection).toHaveBeenCalledTimes(1);
      expect(harness.native.fetchProducts).not.toHaveBeenCalled();
      await expectInert(harness);

      await connect(harness);
      expect(harness.load).toHaveBeenCalledTimes(1);
      expect(harness.readGrantedTokens).toHaveBeenCalledTimes(2);
      expect(harness.native.initConnection).toHaveBeenCalledTimes(2);
      expect(harness.controller.getState().connection).toBe('ready');
      expect(harness.native.purchaseListeners.size).toBe(1);
    },
  );

  it('is a store error with SH4 when the tokens cannot be read, retried on focus', async () => {
    const harness = createHarness();
    harness.readGrantedTokens.mockRejectedValueOnce(new Error('disk'));
    await connect(harness);
    expect(harness.controller.getState().unavailableReason).toBe('storeError');
    expect(harness.warn.mock.calls).toEqual([[SH4, 'read']]);
    expect(harness.native.addPurchaseListener).not.toHaveBeenCalled();
    expect(harness.native.initConnection).not.toHaveBeenCalled();
    await expectInert(harness);

    await connect(harness);
    expect(harness.controller.getState().connection).toBe('ready');
  });

  it('warns SH5 and continues with no tokens when the stored value was reset', async () => {
    const harness = createHarness();
    harness.readGrantedTokens.mockResolvedValueOnce({ tokens: [], status: 'reset' });
    await connect(harness);
    expect(harness.warn.mock.calls).toEqual([[SH5, 'parse']]);
    expect(harness.controller.getState().connection).toBe('ready');
  });
});

describe('loading the prices (AC-7 step 5, AC-8)', () => {
  it.each([
    ['rejects', () => Promise.reject(codedError('service-error')), 'service-error'],
    ['times out', () => new Promise<never>(() => undefined), 'timeout'],
  ] as const)('is ready with no prices when it %s (SH3, not SH2)', async (_case, fetch, detail) => {
    const harness = createHarness();
    harness.native.fetchProducts.mockImplementationOnce(fetch);
    harness.controller.focus();
    await flush();
    jest.advanceTimersByTime(STORE_TIMEOUT_MS);
    await flush();
    expect(harness.controller.getState()).toMatchObject({ connection: 'ready', prices: {} });
    expect(harness.warn.mock.calls).toEqual([[SH3, detail]]);
    expect(harness.controller.buy('coins_500')).toBe(false);
    expect(harness.controller.buy('no_ads')).toBe(false);
    expect(harness.native.requestPurchase).not.toHaveBeenCalled();
  });

  it('keeps a partial result, warns the missing ids and refetches them on the next focus', async () => {
    const harness = createHarness();
    harness.native.fetchProducts.mockResolvedValueOnce([
      { id: 'coins_500', displayPrice: TEST_PRICES.coins_500 },
      { id: 'no_ads', displayPrice: TEST_PRICES.no_ads },
    ]);
    await connect(harness);
    expect(harness.controller.getState().prices).toEqual({
      coins_500: TEST_PRICES.coins_500,
      no_ads: TEST_PRICES.no_ads,
    });
    expect(harness.warn.mock.calls).toEqual([[SH3, 'coins_1200,coins_2500,coins_6500']]);
    expect(harness.controller.buy('coins_2500')).toBe(false);

    harness.native.fetchProducts.mockRejectedValueOnce(codedError('network-error'));
    await connect(harness);
    expect(harness.native.fetchProducts).toHaveBeenCalledTimes(2);
    expect(Object.keys(harness.controller.getState().prices)).toEqual(['coins_500', 'no_ads']);

    await connect(harness);
    expect(harness.native.fetchProducts).toHaveBeenCalledTimes(3);
    expect(harness.controller.getState().prices).toEqual(TEST_PRICES);
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(3);

    await connect(harness);
    expect(harness.native.fetchProducts).toHaveBeenCalledTimes(3);
    expect(harness.native.getAvailablePurchases).toHaveBeenCalledTimes(4);
    expect(harness.controller.buy('coins_2500')).toBe(true);
  });
});

describe('closing the Shop (AC-9)', () => {
  it('removes the listeners, ends the connection and resets the state', async () => {
    const harness = createHarness();
    await connect(harness);
    harness.controller.close();
    expect(harness.native.purchaseListeners.size).toBe(0);
    expect(harness.native.errorListeners.size).toBe(0);
    expect(harness.native.endConnection).toHaveBeenCalledTimes(1);
    expect(harness.controller.getState()).toBe(INITIAL_SHOP_STATE);
  });

  it('drops late continuations, but ends a connection that succeeds after the close', async () => {
    const harness = createHarness();
    const init = deferred<boolean>();
    harness.native.initConnection.mockReturnValueOnce(init.promise);
    harness.controller.focus();
    await flush();
    harness.controller.close();
    expect(harness.native.endConnection).toHaveBeenCalledTimes(1);

    init.resolve(true);
    await flush();
    expect(harness.native.endConnection).toHaveBeenCalledTimes(2);
    expect(harness.native.fetchProducts).not.toHaveBeenCalled();
    expect(harness.controller.getState()).toBe(INITIAL_SHOP_STATE);
    expect(harness.warn).not.toHaveBeenCalled();
  });

  it('connects again on the next focus after a close', async () => {
    const harness = createHarness();
    await connect(harness);
    harness.controller.close();
    await connect(harness);
    expect(harness.load).toHaveBeenCalledTimes(1);
    expect(harness.native.initConnection).toHaveBeenCalledTimes(2);
    expect(harness.controller.getState().connection).toBe('ready');
  });
});
