import {
  ANDROID_PACKAGE_NAME,
  COIN_PACK_IDS,
  COIN_PACKS,
  isConsumableProduct,
  isShopProductId,
  NO_ADS_PRODUCT_ID,
  SHOP_PRODUCT_IDS,
} from '@/constants/shop';

import { ADMOB_SAMPLE_ANDROID_APP_ID, createAppConfig } from '../../../app.config';

describe('the Shop catalogue (AC-4)', () => {
  it('has the product ids in order', () => {
    expect(COIN_PACK_IDS).toEqual(['coins_500', 'coins_1200', 'coins_2500', 'coins_6500']);
    expect(NO_ADS_PRODUCT_ID).toBe('no_ads');
    expect(SHOP_PRODUCT_IDS).toEqual([
      'coins_500',
      'coins_1200',
      'coins_2500',
      'coins_6500',
      'no_ads',
    ]);
  });

  it('has the amounts, badges and piles', () => {
    expect(COIN_PACKS).toEqual({
      coins_500: { coins: 500, badge: null, pileCoins: 2 },
      coins_1200: { coins: 1200, badge: null, pileCoins: 3 },
      coins_2500: { coins: 2500, badge: 'popular', pileCoins: 4 },
      coins_6500: { coins: 6500, badge: 'bestValue', pileCoins: 5 },
    });
  });

  it('recognises only the Shop products', () => {
    for (const id of SHOP_PRODUCT_IDS) {
      expect(isShopProductId(id)).toBe(true);
    }
    for (const value of ['coins_100', 'NO_ADS', '', null, undefined, 500, 'toString']) {
      expect(isShopProductId(value)).toBe(false);
    }
  });

  it('consumes the coin packs but not No Ads', () => {
    for (const id of COIN_PACK_IDS) {
      expect(isConsumableProduct(id)).toBe(true);
    }
    expect(isConsumableProduct('no_ads')).toBe(false);
  });

  it('uses the app config package name', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: false,
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
    });
    expect(ANDROID_PACKAGE_NAME).toBe(config.android?.package);
  });
});
