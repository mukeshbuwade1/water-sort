import { type RewardedAvailability } from '@/ads';
import {
  ADD_BOTTLE_AD_PANEL_TEXT,
  addBottleAdPanelMode,
  addBottlePanelStep,
  addBottlePress,
} from '@/game-ui/add-bottle-ad';

const ALL: readonly RewardedAvailability[] = [
  'ready',
  'showing',
  'loading',
  'idle',
  'noFill',
  'unreachable',
  'off',
];

describe('addBottlePress', () => {
  it('shows a loaded ad, and adds the bottle free only when the build has no rewarded ads', () => {
    expect(addBottlePress('ready')).toBe('watch');
    expect(addBottlePress('off')).toBe('free');
    expect(addBottlePress('showing')).toBe('none');
  });

  it('asks the ad network again for everything else, even a remembered no fill', () => {
    for (const availability of ['loading', 'idle', 'noFill', 'unreachable'] as const) {
      expect(addBottlePress(availability)).toBe('ask');
    }
  });
});

describe('addBottlePanelStep', () => {
  it('waits, offers the ad, or closes for an ad on screen', () => {
    expect(addBottlePanelStep('loading')).toBe('wait');
    expect(addBottlePanelStep('idle')).toBe('wait');
    expect(addBottlePanelStep('ready')).toBe('offer');
    expect(addBottlePanelStep('showing')).toBe('close');
  });

  it('checks the internet before a free bottle for no fill, since offline can look the same', () => {
    expect(addBottlePanelStep('noFill')).toBe('checkInternet');
  });

  it('adds the bottle free without ads in the build, and blocks when ads cannot be reached', () => {
    expect(addBottlePanelStep('off')).toBe('free');
    expect(addBottlePanelStep('unreachable')).toBe('blocked');
  });
});

describe('addBottleAdPanelMode', () => {
  it('shows a note until Try again, else the loaded ad or loading', () => {
    for (const availability of ALL) {
      expect(addBottleAdPanelMode('blocked', availability)).toBe('blocked');
      expect(addBottleAdPanelMode('offline', availability)).toBe('offline');
    }
    expect(addBottleAdPanelMode(null, 'ready')).toBe('ready');
    expect(addBottleAdPanelMode(null, 'loading')).toBe('loading');
    expect(addBottleAdPanelMode(null, 'noFill')).toBe('loading');
  });

  it('tells a blocked player how to fix it', () => {
    expect(ADD_BOTTLE_AD_PANEL_TEXT.blocked.message).toContain('ad blocker or private DNS');
    expect(ADD_BOTTLE_AD_PANEL_TEXT.offline.message).toContain('Connect');
  });
});
