import { Linking } from 'react-native';

import {
  openPlayStoreListing,
  PLAY_STORE_MARKET_URL,
  PLAY_STORE_WEB_URL,
} from '@/prompts/play-store';

jest.mock('@/analytics/analytics', () => ({ logEvent: jest.fn() }));

const analytics = jest.requireMock<{ logEvent: jest.Mock }>('@/analytics/analytics');

let openURL: jest.SpyInstance;

beforeEach(() => {
  analytics.logEvent.mockClear();
  openURL = jest.spyOn(Linking, 'openURL');
});

afterEach(() => {
  openURL.mockRestore();
});

describe('openPlayStoreListing (AC-42)', () => {
  it('has the listing URLs for the package', () => {
    expect(PLAY_STORE_MARKET_URL).toBe('market://details?id=com.water.sort.game.puzzle');
    expect(PLAY_STORE_WEB_URL).toBe(
      'https://play.google.com/store/apps/details?id=com.water.sort.game.puzzle',
    );
  });

  it('opens the Play Store app and logs play_store_opened', async () => {
    openURL.mockResolvedValue(true);
    await expect(openPlayStoreListing('settings')).resolves.toBe(true);
    expect(openURL.mock.calls).toEqual([[PLAY_STORE_MARKET_URL]]);
    expect(analytics.logEvent).toHaveBeenCalledWith('play_store_opened', { placement: 'settings' });
  });

  it('falls back to the web listing when the app cannot open', async () => {
    openURL.mockRejectedValueOnce(new Error('no handler')).mockResolvedValueOnce(true);
    await expect(openPlayStoreListing('prompt')).resolves.toBe(true);
    expect(openURL.mock.calls).toEqual([[PLAY_STORE_MARKET_URL], [PLAY_STORE_WEB_URL]]);
    expect(analytics.logEvent).toHaveBeenCalledWith('play_store_opened', { placement: 'prompt' });
  });

  it('resolves false, logging nothing, when both fail (a throw too)', async () => {
    openURL
      .mockImplementationOnce(() => {
        throw new Error('sync');
      })
      .mockRejectedValueOnce(new Error('no browser'));
    await expect(openPlayStoreListing('profile')).resolves.toBe(false);
    expect(analytics.logEvent).not.toHaveBeenCalled();
  });
});
