import {
  connect,
  createHarness,
  flush,
  loggedParams,
  purchased,
} from '@/shop/__fixtures__/shop-harness';
import { STORE_TIMEOUT_MS } from '@/shop/store-calls';

const SH7 =
  'A purchase could not be finished with Google Play; it will be retried the next time the Shop is shown.';
const SH8 = 'Google Play reported a purchase the game cannot use; it was ignored.';

/** A verdict a server check could give for a token bought as a different product. */
const REJECTED = { ok: false, reason: 'unknownProduct' } as const;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('re-applying No Ads for a token granted before (AC-15)', () => {
  it('verifies the purchase again before turning No Ads back on', async () => {
    const harness = createHarness({ storedTokens: ['owned'] });
    const purchase = purchased('no_ads', 'owned');
    harness.native.getAvailablePurchases.mockResolvedValue([purchase]);
    await connect(harness);

    expect(harness.verify.mock.calls).toEqual([[purchase]]);
    expect(harness.grantNoAds).toHaveBeenCalledTimes(1);
    expect(harness.native.finishTransaction.mock.calls).toEqual([[purchase, false]]);
    expect(harness.logEvent).not.toHaveBeenCalled();
    expect(harness.controller.getState().notice).toBeNull();
  });

  it('does not turn No Ads on or finish when the check rejects it (reconcile)', async () => {
    const harness = createHarness({ storedTokens: ['coin-token'] });
    harness.verify.mockResolvedValueOnce(REJECTED);
    harness.native.getAvailablePurchases.mockResolvedValue([purchased('no_ads', 'coin-token')]);
    await connect(harness);

    expect(harness.grantNoAds).not.toHaveBeenCalled();
    expect(harness.player.noAds).toBe(false);
    expect(harness.savePlayer).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(harness.logEvent).not.toHaveBeenCalled();
    expect(harness.warn.mock.calls).toEqual([[SH8, 'unknownProduct']]);
    expect(harness.storedTokens()).toEqual(['coin-token']);
  });

  it('reports a rejected one from the purchase event as a verification error', async () => {
    const harness = createHarness({ storedTokens: ['coin-token'] });
    await connect(harness);
    harness.verify.mockResolvedValueOnce(REJECTED);
    harness.native.emitPurchase(purchased('no_ads', 'coin-token'));
    await flush();

    expect(harness.grantNoAds).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction).not.toHaveBeenCalled();
    expect(loggedParams(harness, 'purchase_failed')).toEqual([
      { product: 'no_ads', reason: 'verification' },
    ]);
    expect(harness.controller.getState().notice).toEqual({ kind: 'error', error: 'verification' });
  });

  it('does not count a rejected one as restored', async () => {
    const harness = createHarness({ storedTokens: ['coin-token'] });
    await connect(harness);
    harness.verify.mockResolvedValueOnce(REJECTED);
    harness.native.getAvailablePurchases.mockResolvedValue([purchased('no_ads', 'coin-token')]);
    harness.controller.restore();
    await flush();

    expect(harness.grantNoAds).not.toHaveBeenCalled();
    expect(harness.controller.getState()).toMatchObject({
      restoring: false,
      notice: { kind: 'nothingToRestore' },
    });
  });

  it('still only finishes a coin pack granted before, without verifying it again', async () => {
    const harness = createHarness({ storedTokens: ['coins'] });
    const purchase = purchased('coins_500', 'coins');
    harness.native.getAvailablePurchases.mockResolvedValue([purchase]);
    await connect(harness);

    expect(harness.verify).not.toHaveBeenCalled();
    expect(harness.grantCoins).not.toHaveBeenCalled();
    expect(harness.native.finishTransaction.mock.calls).toEqual([[purchase, true]]);
  });
});

describe('a finish that never answers (AC-20)', () => {
  it('gives up after the store timeout with SH7, so the next purchase still runs', async () => {
    const harness = createHarness();
    await connect(harness);
    harness.native.finishTransaction.mockReturnValueOnce(new Promise<void>(() => undefined));
    harness.native.emitPurchase(purchased('coins_500', 'stuck'));
    harness.native.emitPurchase(purchased('coins_1200', 'next'));
    await flush();
    expect(harness.grantCoins.mock.calls).toEqual([[500]]);
    expect(harness.warn).not.toHaveBeenCalled();

    jest.advanceTimersByTime(STORE_TIMEOUT_MS);
    await flush();
    expect(harness.warn.mock.calls).toEqual([[SH7, 'timeout']]);
    expect(harness.grantCoins.mock.calls).toEqual([[500], [1200]]);
    expect(harness.native.finishTransaction).toHaveBeenCalledTimes(2);
  });

  it('lets RESTORE PURCHASES end after the timeout', async () => {
    const harness = createHarness();
    await connect(harness);
    harness.native.finishTransaction.mockReturnValueOnce(new Promise<void>(() => undefined));
    harness.native.getAvailablePurchases.mockResolvedValue([purchased('no_ads', 'slow')]);
    harness.controller.restore();
    await flush();
    expect(harness.controller.getState().restoring).toBe(true);

    jest.advanceTimersByTime(STORE_TIMEOUT_MS);
    await flush();
    expect(harness.controller.getState()).toMatchObject({
      restoring: false,
      notice: { kind: 'restored' },
    });
    expect(harness.player.noAds).toBe(true);
  });
});
