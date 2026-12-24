import { type ThemeColors, useTheme } from '@mukeshbuwade1/game-ui';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type AddBottleIconProps = {
  size: number;
  /** A theme colour; the kit's text-on-tint colour by default, as for the kit's `Icon`. */
  color?: keyof ThemeColors;
};

/** In 24-point units: the tube's lip, its body, then the plus. */
const ADD_BOTTLE_PATH =
  'M4.25 2.5h5.5a1.25 1.25 0 0 1 0 2.5h-5.5a1.25 1.25 0 0 1 0-2.5z M4 5v13a3 3 0 0 0 6 0V5 M17.5 9.5v7 M14 13h7';

/**
 * Add bottle's icon: an empty tube with the board's ring lip, and a plus beside it. It is drawn
 * like the kit's icons (24-point lines, 2 points wide, round ends), so it sits evenly beside them.
 * Decorative: the control around it carries the label.
 */
export function AddBottleIcon({ size, color = 'accentText' }: AddBottleIconProps) {
  const { colors } = useTheme();

  // Hidden from screen readers by the View, as the kit's Icon is.
  return (
    <View aria-hidden>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors[color]}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round">
        <Path d={ADD_BOTTLE_PATH} />
      </Svg>
    </View>
  );
}
