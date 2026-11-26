import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

type EntranceOptions = {
  /** With Reduce Motion on, the element starts at its final values and nothing animates. */
  reduceMotion: boolean;
  /** Wait before the entrance starts. */
  delayMs?: number;
  /** Fade from transparent, and rise if `riseFrom` is set, over this long; omit to stay opaque. */
  durationMs?: number;
  /** Start this many points lower and move up into place over `durationMs`. */
  riseFrom?: number;
  /** Start at this scale and spring to full size. */
  popFrom?: number;
};

/**
 * A one-time entrance for a result overlay element, played on mount: a fade, a rise, a spring
 * scale, or a mix. Returns the animated style for an `Animated.View`. Under Reduce Motion the
 * first frame already shows the final values, and no timing, spring or delay runs.
 */
export function useEntrance({
  reduceMotion,
  delayMs = 0,
  durationMs,
  riseFrom,
  popFrom,
}: EntranceOptions) {
  const opacity = useSharedValue<number>(reduceMotion || durationMs === undefined ? 1 : 0);
  const translateY = useSharedValue<number>(reduceMotion ? 0 : (riseFrom ?? 0));
  const scale = useSharedValue<number>(reduceMotion ? 1 : (popFrom ?? 1));

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    const delayed = <T extends number>(animation: T) =>
      delayMs > 0 ? withDelay(delayMs, animation) : animation;
    if (durationMs !== undefined) {
      opacity.set(delayed(withTiming(1, { duration: durationMs })));
      if (riseFrom !== undefined) {
        translateY.set(delayed(withTiming(0, { duration: durationMs })));
      }
    }
    if (popFrom !== undefined) {
      scale.set(delayed(withSpring(1)));
    }
  }, [delayMs, durationMs, opacity, popFrom, reduceMotion, riseFrom, scale, translateY]);

  return useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));
}
