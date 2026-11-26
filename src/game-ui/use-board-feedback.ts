import { useEffect, useEffectEvent } from 'react';
import { AccessibilityInfo } from 'react-native';

import { feedbackAnnouncement } from '@/game-ui/bottle-label';
import { type HapticKind, playHaptic } from '@/game-ui/haptics';
import { type SessionEvent } from '@/game-ui/session';

/**
 * The haptic for a session event. Putting a bottle down is silent. A completed bottle's success
 * haptic plays when its pour settles, or at once when the pour was not animated. An undo and an
 * added bottle get the light pour tap, and a reset the selection tick.
 */
function hapticFor(event: SessionEvent): HapticKind | null {
  switch (event.kind) {
    case 'select':
    case 'reset':
      return 'select';
    case 'deselect':
      return null;
    case 'invalid':
      return 'invalid';
    case 'pour':
      return !event.animated && event.completesTarget ? 'complete' : 'pour';
    case 'settled':
      return event.completesTarget ? 'complete' : null;
    case 'undo':
    case 'addBottle':
      return 'pour';
  }
}

/**
 * Plays the haptic and the screen-reader announcement for each new session event. Haptics follow
 * the current Vibration setting, read when the event arrives, so toggling it mid-level applies to
 * the next event without replaying the last one. Announcements play whatever the setting.
 */
export function useBoardFeedback(
  lastEvent: SessionEvent | null,
  { vibration }: { vibration: boolean },
): void {
  const playFeedback = useEffectEvent((event: SessionEvent) => {
    const haptic = hapticFor(event);
    if (haptic !== null && vibration) {
      playHaptic(haptic);
    }
    const announcement = feedbackAnnouncement(event);
    if (announcement !== null) {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  });

  useEffect(() => {
    if (lastEvent !== null) {
      playFeedback(lastEvent);
    }
  }, [lastEvent]);
}
