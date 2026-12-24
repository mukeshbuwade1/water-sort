import { FREE_COINS_REWARD } from '@/constants/shop';
import {
  FREE_COINS_AMOUNT_TEXT,
  FREE_COINS_ANNOUNCEMENT,
  FREE_COINS_DESCRIPTION,
  freeCoinsView,
} from '@/game-ui/free-coins-model';

describe('the Free coins card', () => {
  it('is hidden without rewarded ads', () => {
    expect(freeCoinsView('unavailable')).toBeNull();
  });

  it.each(['idle', 'loading'] as const)('waits for a video while %p', (status) => {
    expect(freeCoinsView(status)).toEqual({
      button: {
        label: 'Loading...',
        disabled: true,
        accessibilityLabel: 'Free coins, loading the video',
        tone: 'off',
      },
    });
  });

  it('offers Watch while a video is loaded', () => {
    expect(freeCoinsView('ready')).toEqual({
      button: {
        label: 'Watch',
        disabled: false,
        accessibilityLabel: 'Watch a video to get 30 free coins',
        tone: 'ready',
      },
    });
  });

  it('disables Watch while the video is on screen', () => {
    expect(freeCoinsView('showing')?.button.disabled).toBe(true);
  });

  it('says the reward in its texts', () => {
    expect(FREE_COINS_REWARD).toBe(30);
    expect(FREE_COINS_DESCRIPTION).toBe('Watch a video to get 30 coins.');
    expect(FREE_COINS_AMOUNT_TEXT).toBe('+30');
    expect(FREE_COINS_ANNOUNCEMENT).toBe('30 coins added.');
  });
});
