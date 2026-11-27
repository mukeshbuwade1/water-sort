/**
 * The rewarded offers' maths and text: x2 COINS on COMPLETED! and FREE HEART on OUT OF HEARTS.
 * Pure: no React or React Native, so every rule and string is unit-tested.
 */
import { groupThousands, toWholeCount } from '@/utils/format';

/** A rewarded offer, ready to render as a button. */
export type RewardedOffer = {
  label: string;
  accessibilityLabel: string;
  /** True while the ad is on screen. */
  disabled: boolean;
  onPress: () => void;
};

export const FREE_HEART_LABEL = 'FREE HEART';
export const FREE_HEART_ACCESSIBILITY_LABEL = 'Watch an ad for a free heart';
/** Announced once the ad that paid the heart has closed. */
export const FREE_HEART_ANNOUNCEMENT = 'You got a free heart.';

/**
 * The extra coins x2 COINS pays: the win's coins times (multiplier - 1). 0 on a replay that paid
 * nothing, or with a multiplier of 1, so then there is no offer.
 */
export function doubleCoinsExtra(winCoins: number, multiplier: number): number {
  return toWholeCount(winCoins) * Math.max(0, toWholeCount(multiplier) - 1);
}

/** "x2 COINS" */
export function doubleCoinsLabel(multiplier: number): string {
  return `x${toWholeCount(multiplier)} COINS`;
}

/** "Watch an ad for 1,000 more coins" */
export function doubleCoinsAccessibilityLabel(extra: number): string {
  return `Watch an ad for ${groupThousands(extra)} more coins`;
}

/** "You got 1,000 more coins." */
export function doubleCoinsAnnouncement(extra: number): string {
  return `You got ${groupThousands(extra)} more coins.`;
}
