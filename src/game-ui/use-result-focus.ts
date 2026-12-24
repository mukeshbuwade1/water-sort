import { type RefObject, useEffect, useEffectEvent } from 'react';
import { type ViewInstance } from 'react-native';

import { Motion } from '@/constants/theme';
import { moveAccessibilityFocus } from '@/game-ui/accessibility';

/** A result overlay's buttons fade in after this long (Reduce Motion off). */
export const RESULT_BUTTONS_DELAY_MS = 400;

/**
 * Once a result overlay (level complete, FAILED!) is revealed, moves screen-reader focus to `target`
 * (FAILED!'s main button, the level complete title), then calls `onFocused`, which announces the
 * result after what the target reads. With motion on it waits until the buttons have faded in, so
 * the card is settled. It runs again each time the overlay mounts, such as FAILED! returning from
 * Out of hearts.
 */
export function useResultFocus<T extends ViewInstance>(
  buttonRef: RefObject<T | null>,
  reduceMotion: boolean,
  onFocused: () => void,
): void {
  const afterFocus = useEffectEvent(onFocused);

  useEffect(() => {
    const delayMs = reduceMotion ? 0 : RESULT_BUTTONS_DELAY_MS + Motion.panelFadeMs;
    const timeout = setTimeout(() => {
      moveAccessibilityFocus(buttonRef.current);
      afterFocus();
    }, delayMs);
    return () => clearTimeout(timeout);
  }, [buttonRef, reduceMotion]);
}
