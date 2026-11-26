import { useEffect, useState } from 'react';
import {
  type AnimatedStyle,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { Motion } from '@/constants/theme';
import { countUpValue } from '@/game-ui/coin-count';

type CoinCount = {
  /** The whole number to show now; it counts towards `amount` after each change. */
  shown: number;
  /** The value the current count started from; equal to `amount` at rest. */
  countFrom: number;
  /** Scale pulse for the coin and its pill at the start of each count. */
  pulseStyle: AnimatedStyle<{ transform: { scale: number }[] }>;
};

const COUNT_TIMING = { duration: Motion.coinCountMs, easing: Easing.out(Easing.cubic) };
const PULSE_UP = { duration: Motion.coinPulseUpMs };
const PULSE_DOWN = { duration: Motion.coinPulseDownMs };
const STATIC_STYLE = { transform: [{ scale: 1 }] };

/**
 * Counts a coin balance up or down to each new `amount` over `Motion.coinCountMs`, with a short
 * pulse as each count starts. The first value shows at once. A change during a count restarts it
 * from the number shown at that moment. The UI thread sends a value to React only when the whole
 * number changes. Under Reduce Motion it returns `amount` as is and starts no animation.
 */
export function useCoinCount(amount: number): CoinCount {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(amount);
  const [countFrom, setCountFrom] = useState(amount);
  const from = useSharedValue(amount);
  const to = useSharedValue(amount);
  const progress = useSharedValue(1);
  const scale = useSharedValue(1);

  useAnimatedReaction(
    () => countUpValue(from.get(), to.get(), progress.get()),
    (value, previous) => {
      if (previous !== null && value !== previous) {
        scheduleOnRN(setShown, value);
      }
    },
  );

  // Starts a count on the UI thread, where the number on screen is known exactly, so a restarted
  // count never steps back. The first run finds `amount` already as the target and does nothing.
  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    scheduleOnUI(() => {
      'worklet';
      if (to.get() === amount) {
        return;
      }
      const start = countUpValue(from.get(), to.get(), progress.get());
      const wasCounting = progress.get() < 1;
      from.set(start);
      to.set(amount);
      if (start === amount) {
        progress.set(1);
        scheduleOnRN(setCountFrom, amount);
        return;
      }
      if (wasCounting) {
        scheduleOnRN(setCountFrom, start);
      }
      progress.set(0);
      progress.set(
        withTiming(1, COUNT_TIMING, (finished) => {
          if (finished) {
            scheduleOnRN(setCountFrom, amount);
          }
        }),
      );
      scale.set(
        withSequence(withTiming(Motion.coinPulseScale, PULSE_UP), withTiming(1, PULSE_DOWN)),
      );
    });
  }, [amount, from, progress, reduceMotion, scale, to]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  if (reduceMotion) {
    return { shown: amount, countFrom: amount, pulseStyle: STATIC_STYLE };
  }
  return { shown, countFrom, pulseStyle };
}
