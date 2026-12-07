import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { GameIcon } from '@/components/ui/game-icon';
import { GameText } from '@/components/ui/game-text';
import { GameColors, GlassColors, Opacity, Typography } from '@/constants/theme';
import {
  type BottleGeometry,
  FLASK_HEIGHT,
  FLASK_OUTER_PATH,
  FLASK_WIDTH,
} from '@/game-ui/bottle-geometry';
import { usePressScale } from '@/hooks/use-press-scale';

type AddBottleSlotProps = {
  /** The touch cell on the board: top-left corner and size, in points. */
  frame: { x: number; y: number; width: number; height: number };
  geometry: BottleGeometry;
  disabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

const ICON_RATIO = 0.5;
/** The caption is at most a quarter of the cell wide per point of type, so "BOTTLE" fits the cell. */
const CELL_WIDTHS_PER_POINT = 4;
const LINE_HEIGHT_RATIO = 1.3;
const OUTLINE_VIEW_BOX = `0 0 ${FLASK_WIDTH} ${FLASK_HEIGHT}`;
/** The dashed outline's width and dash pattern, in flask units. */
const OUTLINE_UNITS = 3;
const OUTLINE_DASH = '7 6';

/**
 * The dashed "+ ADD BOTTLE" cell after the last bottle. It is laid out like a bottle cell, so the
 * bottle bought here takes its place without moving any other. The full cell is the button; the
 * outline, icon and caption are decorative, and the caption may run into the cell's gaps.
 */
export function AddBottleSlot({
  frame,
  geometry,
  disabled,
  accessibilityLabel,
  onPress,
}: AddBottleSlotProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
  const fontSize = Math.min(
    Typography.label.fontSize,
    Math.floor(frame.width / CELL_WIDTHS_PER_POINT),
  );
  const cellStyle = { left: frame.x, top: frame.y, width: frame.width, height: frame.height };
  const boxStyle = { height: geometry.height };
  const outlineStyle = {
    left: (frame.width - geometry.width) / 2,
    width: geometry.width,
    height: geometry.height,
  };
  const captionStyle = { fontSize, lineHeight: Math.round(fontSize * LINE_HEIGHT_RATIO) };

  return (
    <View style={[styles.cell, cellStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Adds an empty bottle to the board."
        accessibilityState={{ disabled }}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.pressable}>
        <Animated.View
          aria-hidden
          style={[styles.box, boxStyle, disabled ? styles.disabled : null, animatedStyle]}>
          <View style={[styles.outline, outlineStyle]}>
            <Svg width={geometry.width} height={geometry.height} viewBox={OUTLINE_VIEW_BOX}>
              <Path
                d={FLASK_OUTER_PATH}
                fill={GlassColors.glass}
                stroke={GlassColors.rim}
                strokeWidth={OUTLINE_UNITS}
                strokeDasharray={OUTLINE_DASH}
                strokeLinejoin="round"
              />
            </Svg>
          </View>
          <GameIcon
            name="plus-thick"
            size={Math.round(geometry.width * ICON_RATIO)}
            color={GameColors.white}
          />
          <GameText variant="label" numberOfLines={1} style={[styles.caption, captionStyle]}>
            ADD
          </GameText>
          <GameText variant="label" numberOfLines={1} style={[styles.caption, captionStyle]}>
            BOTTLE
          </GameText>
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
  },
  pressable: {
    flex: 1,
  },
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: Opacity.disabled,
  },
  outline: {
    position: 'absolute',
    top: 0,
  },
  caption: {
    textAlign: 'center',
  },
});
