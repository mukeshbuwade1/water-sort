import { FULL_ENV } from '@/ads/__fixtures__/ads-harness';
import { loadMobileAds } from '@/ads/load-mobile-ads.android';
import { type FullScreenAdEvent, type NativeMobileAds } from '@/ads/types';

type InitListener = { onInitSuccess: () => void; onInitFailed: (error: unknown) => void };

const mockLevelPlay = {
  init: jest.fn<Promise<void>, [unknown, InitListener]>(),
  /** The listener of the last ad created, which LevelPlay ads hold one of. */
  adListener: {} as Record<string, (error: unknown) => void>,
};

jest.mock('expo', () => ({ isRunningInExpoGo: () => false }));

jest.mock('unity-levelplay-mediation', () => {
  class MockAd {
    setListener(listener: Record<string, (error: unknown) => void>) {
      mockLevelPlay.adListener = listener;
    }
    loadAd = () => Promise.resolve();
  }
  return {
    LevelPlay: { init: mockLevelPlay.init },
    LevelPlayInitRequest: { builder: (appKey: string) => ({ build: () => ({ appKey }) }) },
    LevelPlayRewardedAd: MockAd,
    LevelPlayInterstitialAd: MockAd,
    LevelPlayAdSize: { BANNER: {} },
    LevelPlayBannerAdView: () => null,
  };
});

jest.mock('react-native-google-mobile-ads', () => ({}));

function adapter(): NativeMobileAds {
  const result = loadMobileAds({ ...FULL_ENV, EXPO_PUBLIC_LEVELPLAY_APP_KEY: '85460dcd' });
  if (result.native === null) {
    throw new Error(`expected an adapter, got ${result.reason}`);
  }
  return result.native;
}

beforeEach(() => {
  mockLevelPlay.init.mockReset();
});

describe('LevelPlay error codes (Add Bottle tells "no ad" from "can\'t reach ads")', () => {
  it('maps every no-fill code to no-fill, and a missing or wrong unit ID to invalid-unit', () => {
    const seen: FullScreenAdEvent[] = [];
    adapter()
      .createRewarded('unit-r')
      .addListener((event) => seen.push(event));
    for (const errorCode of [509, 1024, 1035, 624, 626, 2070]) {
      mockLevelPlay.adListener.onAdLoadFailed?.({ errorCode });
    }
    expect(seen.map((event) => (event.type === 'error' ? event.reason : event.type))).toEqual([
      'no-fill',
      'no-fill',
      'no-fill',
      'invalid-unit',
      'invalid-unit',
      '2070',
    ]);
  });
});

describe('starting LevelPlay again', () => {
  it('starts it again after a failed start, as the player retries, and once after success', async () => {
    const native = adapter();
    mockLevelPlay.init
      .mockImplementationOnce((_request, listener) => {
        listener.onInitFailed({ errorCode: 2070 });
        return Promise.resolve();
      })
      .mockImplementation((_request, listener) => {
        listener.onInitSuccess();
        return Promise.resolve();
      });
    await expect(native.initialize()).rejects.toThrow('2070');
    await native.initialize();
    await native.initialize();
    expect(mockLevelPlay.init).toHaveBeenCalledTimes(2);
  });
});
