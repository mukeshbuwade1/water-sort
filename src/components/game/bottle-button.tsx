import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { BottleCap } from '@/components/game/bottle-cap';
import { BottleGlass, type LiquidTransfer } from '@/components/game/bottle-glass';
import { CompletionSparkle } from '@/components/game/completion-sparkle';
import { GameColors } from '@/constants/theme';
import { type Bottle } from '@/game';
import {
  type BottleGeometry,
  FLASK_HEIGHT,
  FLASK_OUTER_PATH,
  FLASK_WIDTH,
} from '@/game-ui/bottle-geometry';
import { type PourPose } from '@/game-ui/pour-pose';
import { useBottleMotion } from '@/game-ui/use-bottle-motion';

/** This bottle's part in the active pour; the source also gets the pose it flies to. */
export type BottlePour = LiquidTransfer & { pose: PourPose | null };

type BottleButtonProps = {
  index: number;
  bottle: Bottle;
  /** The touch cell on the board: top-left corner and size, in points. */
  frame: { x: number; y: number; width: number; height: number };
  geometry: BottleGeometry;
  isSelected: boolean;
  pour: BottlePour | null;
  shakeToken: number | null;
  celebrateToken: number | null;
  /** Shows the cap (and hosts the sparkles). False while the bottle is being filled. */
  isComplete: boolean;
  disabled: boolean;
  label: string;
  hint: string | undefined;
  reduceMotion: boolean;
  onPress: (index: number) => void;
};

/** The selected bottle and the pouring source draw above every other bottle. */
const RAISED_Z_INDEX = 1;
/** Width of the red invalid-move outline, in flask units. */
const FLASH_STROKE_UNITS = 4;

/**
 * One bottle on the board: an absolutely positioned cell that lifts, flies, tilts and shakes,
 * wrapping a full-cell button (the gaps belong to the cell, since web has no `hitSlop`). Inside
 * sit the centred glass, the red invalid-move outline, the cap and the completion sparkles; all
 * of those are decorative, and the button carries the label, hint and state.
 */
export function BottleButton({
  index,
  bottle,
  frame,
  geometry,
  isSelected,
  pour,
  shakeToken,
  celebrateToken,
  isComplete,
  disabled,
  label,
  hint,
  reduceMotion,
  onPress,
}: BottleButtonProps) {
  const isSource = pour !== null && pour.role === 'source';
  const { motionStyle, flashStyle } = useBottleMotion({
    isSelected,
    sourcePourId: isSource ? pour.id : null,
    pourPose: isSource ? pour.pose : null,
    shakeToken,
    reduceMotion,
  });
  const cellStyle = {
    left: frame.x,
    top: frame.y,
    width: frame.width,
    height: frame.height,
    zIndex: isSelected || isSource ? RAISED_Z_INDEX : 0,
  };
  const boxStyle = { width: geometry.width, height: geometry.height };

  return (
    <Animated.View style={[styles.cell, cellStyle, motionStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityState={{ selected: isSelected, disabled }}
        aria-selected={isSelected}
        disabled={disabled}
        onPress={() => onPress(index)}
        style={styles.pressable}>
        <View style={boxStyle}>
          <BottleGlass
            geometry={geometry}
            bottle={bottle}
            transfer={pour}
            isSelected={isSelected}
          />
          <Animated.View pointerEvents="none" aria-hidden style={[styles.flash, flashStyle]}>
            <Svg
              width={geometry.width}
              height={geometry.height}
              viewBox={`0 0 ${FLASK_WIDTH} ${FLASK_HEIGHT}`}>
              <Path
                d={FLASK_OUTER_PATH}
                fill="none"
                stroke={GameColors.redTop}
                strokeWidth={FLASH_STROKE_UNITS}
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
          {isComplete ? <BottleCap geometry={geometry} /> : null}
          {isComplete ? (
            <CompletionSparkle
              token={celebrateToken}
              geometry={geometry}
              reduceMotion={reduceMotion}
            />
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
  },
  pressable: {
    flex: 1,
    alignItems: 'center',
  },
  flash: {
    ...StyleSheet.absoluteFill,
  },
});
