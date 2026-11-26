import { useEffect } from 'react';
import {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {
  INVALID_FLASH_MS,
  LIFT_DISTANCE,
  LIFT_SPRING,
  POUR_MOVE_MS,
  POUR_RETURN_MS,
  POUR_TRANSFER_MS,
  SHAKE_DISTANCE,
  SHAKE_STEP_MS,
} from '@/game-ui/constants';
import { type PourPose } from '@/game-ui/pour-pose';

type BottleMotionInput = {
  isSelected: boolean;
  /** The active pour's id while this bottle is its source, else null. */
  sourcePourId: number | null;
  /** Where this bottle flies while it is the pour source. */
  pourPose: PourPose | null;
  /** A new non-null value plays the invalid-move cues. */
  shakeToken: number | null;
  reduceMotion: boolean;
};

/** How long the red invalid-move outline takes to fade out. */
const FLASH_FADE_MS = 120;

const MOVE_TIMING = { duration: POUR_MOVE_MS, easing: Easing.out(Easing.cubic) };
const RETURN_TIMING = { duration: POUR_RETURN_MS, easing: Easing.inOut(Easing.cubic) };
const SHAKE_TIMING = { duration: SHAKE_STEP_MS };
/** The flash is a colour cue, not motion, so it plays in full under Reduce Motion. */
const FLASH_SHOW = { duration: 0, reduceMotion: ReduceMotion.Never };
const FLASH_FADE = { duration: FLASH_FADE_MS, reduceMotion: ReduceMotion.Never };

/** Fly to `value`, hold it while the liquid moves, then fly back to rest. */
function pourTo(value: number) {
  return withSequence(
    withTiming(value, MOVE_TIMING),
    withDelay(POUR_TRANSFER_MS, withTiming(0, RETURN_TIMING)),
  );
}

/**
 * A bottle's motion, driven only by its props: the lift spring, the pour flight (from wherever the
 * lift left it), the invalid-move shake and the red flash. It never changes session state; the
 * session's own timer unlocks input. Springs and timings keep Reanimated's default
 * `ReduceMotion.System`, so with Reduce Motion on they jump to their end values.
 */
export function useBottleMotion({
  isSelected,
  sourcePourId,
  pourPose,
  shakeToken,
  reduceMotion,
}: BottleMotionInput) {
  const translateX = useSharedValue<number>(0);
  const translateY = useSharedValue<number>(0);
  const rotate = useSharedValue<number>(0);
  const shakeX = useSharedValue<number>(0);
  const flash = useSharedValue<number>(0);
  const poseX = pourPose?.translateX ?? 0;
  const poseY = pourPose?.translateY ?? 0;
  const poseDeg = pourPose?.rotateDeg ?? 0;

  useEffect(() => {
    if (sourcePourId !== null) {
      translateX.set(pourTo(poseX));
      translateY.set(pourTo(poseY));
      rotate.set(pourTo(poseDeg));
      return;
    }
    translateY.set(withSpring(isSelected ? -LIFT_DISTANCE : 0, LIFT_SPRING));
  }, [isSelected, poseDeg, poseX, poseY, rotate, sourcePourId, translateX, translateY]);

  useEffect(() => {
    if (shakeToken === null) {
      return;
    }
    flash.set(
      withSequence(
        ReduceMotion.Never,
        withTiming(1, FLASH_SHOW),
        withDelay(INVALID_FLASH_MS, withTiming(0, FLASH_FADE), ReduceMotion.Never),
      ),
    );
    if (!reduceMotion) {
      shakeX.set(
        withSequence(
          withTiming(-SHAKE_DISTANCE, SHAKE_TIMING),
          withTiming(SHAKE_DISTANCE, SHAKE_TIMING),
          withTiming(-SHAKE_DISTANCE, SHAKE_TIMING),
          withTiming(SHAKE_DISTANCE, SHAKE_TIMING),
          withTiming(0, SHAKE_TIMING),
        ),
      );
    }
  }, [flash, reduceMotion, shakeToken, shakeX]);

  const motionStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() + shakeX.get() },
      { translateY: translateY.get() },
      { rotate: `${rotate.get()}deg` },
    ],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() }));

  return { motionStyle, flashStyle };
}
