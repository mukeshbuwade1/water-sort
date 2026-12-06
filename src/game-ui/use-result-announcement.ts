import { useRef } from 'react';

import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';
import { playHaptic } from '@/game-ui/haptics';
import { completedAnnouncement, failedAnnouncementWithOffer } from '@/game-ui/level-outcome';
import { type Failure, type WinResult } from '@/game-ui/level-outcome-helpers';
import { type StreakOffer } from '@/game-ui/win-streak-model';

type ResultAnnouncementInput = {
  won: WinResult | null;
  failure: Failure | null;
  /** The streak saver while it is offered, read out after the failure; null for none. */
  offer: StreakOffer | null;
  vibration: boolean;
};

/**
 * Announces the decided result once per outcome, the first time its overlay has focus, and plays
 * the failure haptic with it when Vibration is on. A win's announcement includes its streak bonus
 * and level chest (and counts both in the coins paid); a failure's includes the pending saver
 * offer.
 */
export function useResultAnnouncement({
  won,
  failure,
  offer,
  vibration,
}: ResultAnnouncementInput): () => void {
  const hasAnnouncedRef = useRef(false);

  return function onResultShown() {
    if (hasAnnouncedRef.current) {
      return;
    }
    if (won !== null) {
      hasAnnouncedRef.current = true;
      const paid = won.coins + (won.streakBonus?.coins ?? 0) + (won.chest?.coins ?? 0);
      announceAfterCurrentSpeech(
        completedAnnouncement(won.stars, paid, won.streakBonus, won.chest),
      );
    } else if (failure !== null) {
      hasAnnouncedRef.current = true;
      announceAfterCurrentSpeech(failedAnnouncementWithOffer(failure.reason, offer));
      if (vibration) {
        playHaptic('invalid');
      }
    }
  };
}
