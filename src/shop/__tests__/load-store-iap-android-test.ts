import type * as LoaderModule from '@/shop/load-store-iap.android';
import { type NativeStoreIap, type StoreError, type StorePurchase } from '@/shop/types';

/** How often the package mock factory ran, and whether requiring it fails. */
const mockPackage = { runs: 0, fail: false };

jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn() }));

jest.mock('expo-iap', () => {
  mockPackage.runs += 1;
  if (mockPackage.fail) {
    throw new Error("Cannot find native module 'ExpoIap'");
  }
  return {
    initConnection: jest.fn(() => Promise.resolve(true)),
    endConnection: jest.fn(() => Promise.resolve(true)),
    fetchProducts: jest.fn(),
    requestPurchase: jest.fn(() => Promise.resolve(null)),
    finishTransaction: jest.fn(() => Promise.resolve()),
    getAvailablePurchases: jest.fn(),
    purchaseUpdatedListener: jest.fn(),
    purchaseErrorListener: jest.fn(),
  };
});

type PackageMock = Record<
  | 'initConnection'
  | 'endConnection'
  | 'fetchProducts'
  | 'requestPurchase'
  | 'finishTransaction'
  | 'getAvailablePurchases'
  | 'purchaseUpdatedListener'
  | 'purchaseErrorListener',
  jest.Mock
>;

/** A fresh Android loader with a fresh package mock; `mockPackage.runs` counts from here. */
function setup({ expoGo = false, fail = false } = {}) {
  jest.resetModules();
  mockPackage.runs = 0;
  mockPackage.fail = fail;
  jest
    .requireMock<{ isRunningInExpoGo: jest.Mock }>('expo')
    .isRunningInExpoGo.mockReturnValue(expoGo);
  const { loadStoreIap } = jest.requireActual<typeof LoaderModule>('@/shop/load-store-iap.android');
  return { loadStoreIap };
}

function loadAdapter(): { native: NativeStoreIap; lib: PackageMock } {
  const { loadStoreIap } = setup();
  const result = loadStoreIap();
  if (result.native === null) {
    throw new Error(`expected an adapter, got ${result.reason}`);
  }
  return { native: result.native, lib: jest.requireMock<PackageMock>('expo-iap') };
}

const RAW_PURCHASE = {
  id: 'order-1',
  productId: 'coins_500',
  purchaseToken: 'token-1',
  purchaseState: 'purchased',
  quantity: 2,
  isAcknowledgedAndroid: false,
  packageNameAndroid: 'com.water.sort.game.puzzle',
  platform: 'android',
};

describe('loadStoreIap on Android (AC-5)', () => {
  it('is expoGo in Expo Go, without evaluating the package', () => {
    const { loadStoreIap } = setup({ expoGo: true });
    expect(loadStoreIap()).toEqual({ native: null, reason: 'expoGo' });
    expect(mockPackage.runs).toBe(0);
  });

  it('is loadFailed when requiring the package throws', () => {
    const { loadStoreIap } = setup({ fail: true });
    expect(loadStoreIap()).toEqual({ native: null, reason: 'loadFailed' });
  });

  it('builds the adapter without calling the store', () => {
    const { lib } = loadAdapter();
    expect(mockPackage.runs).toBe(1);
    for (const mock of Object.values(lib)) {
      expect(mock).not.toHaveBeenCalled();
    }
  });
});

describe('the adapter calls (AC-6)', () => {
  it('connects, ends, requests and finishes with the package API', async () => {
    const { native, lib } = loadAdapter();
    await expect(native.initConnection()).resolves.toBe(true);
    expect(lib.initConnection).toHaveBeenCalledWith();
    await expect(native.endConnection()).resolves.toBeUndefined();
    expect(lib.endConnection).toHaveBeenCalledWith();
    await expect(native.requestPurchase('no_ads')).resolves.toBeUndefined();
    expect(lib.requestPurchase).toHaveBeenCalledWith({
      request: { google: { skus: ['no_ads'] } },
      type: 'in-app',
    });

    lib.getAvailablePurchases.mockResolvedValue([RAW_PURCHASE]);
    const [purchase] = await native.getAvailablePurchases();
    expect(lib.getAvailablePurchases).toHaveBeenCalledWith();
    if (purchase === undefined) {
      throw new Error('expected a purchase');
    }
    await native.finishTransaction(purchase, true);
    expect(lib.finishTransaction).toHaveBeenCalledWith({
      purchase: RAW_PURCHASE,
      isConsumable: true,
    });
    await expect(native.finishTransaction({ ...purchase, raw: null }, false)).rejects.toThrow();
  });

  it('keeps only Shop products with a usable price', async () => {
    const { native, lib } = loadAdapter();
    lib.fetchProducts.mockResolvedValue([
      { id: 'coins_500', displayPrice: '  Price A  ' },
      { id: 'gems_100', displayPrice: 'Price B' },
      { id: 'coins_1200', displayPrice: '   ' },
      { id: 'coins_2500', displayPrice: 'x'.repeat(33) },
      { id: 'coins_6500', displayPrice: 7 },
      { id: 'no_ads', displayPrice: 'y'.repeat(32) },
      null,
    ]);
    await expect(native.fetchProducts(['coins_500', 'no_ads'])).resolves.toEqual([
      { id: 'coins_500', displayPrice: 'Price A' },
      { id: 'no_ads', displayPrice: 'y'.repeat(32) },
    ]);
    expect(lib.fetchProducts).toHaveBeenCalledWith({
      skus: ['coins_500', 'no_ads'],
      type: 'in-app',
    });

    lib.fetchProducts.mockResolvedValue(null);
    await expect(native.fetchProducts(['coins_500'])).resolves.toEqual([]);
  });

  it('maps purchases, keeping the original object in raw', async () => {
    const { native, lib } = loadAdapter();
    const odd = { productId: 'coins_500', purchaseState: 'deferred', quantity: '2' };
    lib.getAvailablePurchases.mockResolvedValue([RAW_PURCHASE, odd, 'junk']);
    const purchases = await native.getAvailablePurchases();
    expect(purchases).toEqual<StorePurchase[]>([
      {
        productId: 'coins_500',
        purchaseToken: 'token-1',
        purchaseState: 'purchased',
        quantity: 2,
        isAcknowledged: false,
        packageName: 'com.water.sort.game.puzzle',
        raw: RAW_PURCHASE,
      },
      {
        productId: 'coins_500',
        purchaseToken: null,
        purchaseState: 'unknown',
        quantity: 1,
        isAcknowledged: null,
        packageName: null,
        raw: odd,
      },
      {
        productId: '',
        purchaseToken: null,
        purchaseState: 'unknown',
        quantity: 1,
        isAcknowledged: null,
        packageName: null,
        raw: 'junk',
      },
    ]);
    expect(purchases[0]?.raw).toBe(RAW_PURCHASE);
  });

  it('wraps the listeners and their removal, mapping errors to their code only', () => {
    const { native, lib } = loadAdapter();
    const removePurchase = jest.fn();
    const removeError = jest.fn();
    lib.purchaseUpdatedListener.mockReturnValue({ remove: removePurchase });
    lib.purchaseErrorListener.mockReturnValue({ remove: removeError });
    const onPurchase = jest.fn<void, [StorePurchase]>();
    const onError = jest.fn<void, [StoreError]>();

    const unsubscribePurchase = native.addPurchaseListener(onPurchase);
    const unsubscribeError = native.addErrorListener(onError);
    const [[purchaseListener]] = lib.purchaseUpdatedListener.mock.calls as [[(p: unknown) => void]];
    const [[errorListener]] = lib.purchaseErrorListener.mock.calls as [[(e: unknown) => void]];
    purchaseListener({ ...RAW_PURCHASE, purchaseState: 'pending' });
    errorListener({ code: 'user-cancelled', message: 'The user cancelled' });
    errorListener({ message: 'no code' });

    expect(onPurchase.mock.calls[0]?.[0]).toMatchObject({ purchaseState: 'pending' });
    expect(onError.mock.calls).toEqual([[{ code: 'user-cancelled' }], [{ code: undefined }]]);
    unsubscribePurchase();
    unsubscribeError();
    expect(removePurchase).toHaveBeenCalledTimes(1);
    expect(removeError).toHaveBeenCalledTimes(1);
  });
});
