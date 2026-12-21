import {
  doubleCoinsAccessibilityLabel,
  doubleCoinsAnnouncement,
  doubleCoinsExtra,
  doubleCoinsLabel,
  FREE_HEART_ACCESSIBILITY_LABEL,
  FREE_HEART_ANNOUNCEMENT,
  FREE_HEART_LABEL,
} from '@/game-ui/ad-offers';

describe('x2 COINS (T9, AC-23, AC-24)', () => {
  it('pays the win coins times (multiplier - 1)', () => {
    expect(doubleCoinsExtra(10, 2)).toBe(10);
    expect(doubleCoinsExtra(10, 3)).toBe(20);
    expect(doubleCoinsExtra(10, 1)).toBe(0);
    expect(doubleCoinsExtra(0, 2)).toBe(0);
  });

  it('labels the button with the reward it would make', () => {
    expect(doubleCoinsLabel(2, 10)).toBe('Watch ad · double to 20');
    expect(doubleCoinsLabel(3, 10)).toBe('Watch ad · x3 to 30');
    expect(doubleCoinsLabel(2, 5000)).toBe('Watch ad · double to 10,000');
  });

  it('describes and announces the extra, with thousands grouped', () => {
    expect(doubleCoinsAccessibilityLabel(10)).toBe('Watch an ad for 10 more coins');
    expect(doubleCoinsAccessibilityLabel(1500)).toBe('Watch an ad for 1,500 more coins');
    expect(doubleCoinsAnnouncement(10)).toBe('You got 10 more coins.');
    expect(doubleCoinsAnnouncement(1500)).toBe('You got 1,500 more coins.');
  });
});

describe('FREE HEART (T9, AC-25, AC-26)', () => {
  it('has its label, accessibility label and announcement', () => {
    expect(FREE_HEART_LABEL).toBe('Free heart');
    expect(FREE_HEART_ACCESSIBILITY_LABEL).toBe('Watch an ad for a free heart');
    expect(FREE_HEART_ANNOUNCEMENT).toBe('You got a free heart.');
  });
});
