import { type RefObject, useEffect, useEffectEvent } from 'react';
import { type PressableInstance } from 'react-native';

import { Motion } from '@/constants/theme';
import { moveAccessibilityFocus } from '@/game-ui/accessibility';

/** A result overlay's buttons fade in after this long (Reduce Motion off). */
export const RESULT_BUTTONS_DELAY_MS = 400;

/**
 * Once a result overlay (COMPLETED!, FAILED!) is revealed, moves screen-reader focus to its main
 * button, then calls `onFocused`, which announces the result after the button's label. With motion
 * on it waits until the button has faded in, so focus lands on a visible button. It runs again each
 * time the overlay mounts, such as FAILED! returning from OUT OF HEARTS.
 */
export function useResultFocus(
  buttonRef: RefObject<PressableInstance | null>,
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
