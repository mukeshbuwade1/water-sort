import {
  createBannerSlotOpener,
  holdBannerSlot,
  isBannerSlotHeld,
  subscribeBannerSlotHold,
} from '@/ads/banner-slot-hold';

describe('holdBannerSlot', () => {
  it('counts holders, and tells subscribers only when the slot becomes held or free', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeBannerSlotHold(listener);
    const releaseLevel = holdBannerSlot();
    const releaseOther = holdBannerSlot();
    expect(isBannerSlotHeld()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    releaseLevel();
    releaseLevel();
    expect(isBannerSlotHeld()).toBe(true);
    releaseOther();
    expect(isBannerSlotHeld()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });
});

describe('createBannerSlotOpener (T0.2: the banner never moves the board mid-level)', () => {
  it('opens at once on Home, where nothing holds the slot', () => {
    const open = jest.fn();
    const opener = createBannerSlotOpener(open);
    opener.onFirstLoad();
    expect(open).toHaveBeenCalledTimes(1);
    opener.dispose();
  });

  it('waits for the level to end when the banner loads mid-level', () => {
    const open = jest.fn();
    const opener = createBannerSlotOpener(open);
    const releaseLevel = holdBannerSlot();
    opener.onFirstLoad();
    expect(open).not.toHaveBeenCalled();
    releaseLevel();
    expect(open).toHaveBeenCalledTimes(1);
    opener.dispose();
  });

  it('forgets a waiting open when the banner goes before the level ends', () => {
    const open = jest.fn();
    const opener = createBannerSlotOpener(open);
    const releaseLevel = holdBannerSlot();
    opener.onFirstLoad();
    opener.onBannerGone();
    releaseLevel();
    expect(open).not.toHaveBeenCalled();
    opener.dispose();
  });

  it('opens nothing once disposed', () => {
    const open = jest.fn();
    const opener = createBannerSlotOpener(open);
    const releaseLevel = holdBannerSlot();
    opener.onFirstLoad();
    opener.dispose();
    releaseLevel();
    expect(open).not.toHaveBeenCalled();
  });
});
