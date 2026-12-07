import Svg, { Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

import { GlossColors, HeartColors } from '@/constants/theme';
import { useSvgId } from '@/hooks/use-svg-id';

type HeartIconProps = {
  /** Width and height in points. */
  size: number;
};

const HEART_PATH =
  'M12 20.3s-7.6-4.7-7.6-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.5c0 5.7-7.6 10.4-7.6 10.4z';

/**
 * The candy heart: a red gradient heart on a darker edge with a white spark, cropped so it fills
 * its box like the icon-font heart did. Decorative: whatever shows it carries the label.
 */
export function HeartIcon({ size }: HeartIconProps) {
  const gradientId = useSvgId('heart');
  return (
    <Svg aria-hidden width={size} height={size} viewBox="3 4.4 18 18">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={HeartColors.top} />
          <Stop offset="1" stopColor={HeartColors.bottom} />
        </LinearGradient>
      </Defs>
      <Path d={HEART_PATH} transform="translate(0 1)" fill={HeartColors.edge} />
      <Path d={HEART_PATH} fill={`url(#${gradientId})`} />
      <Ellipse
        cx={8.6}
        cy={9.8}
        rx={1.9}
        ry={1.1}
        transform="rotate(-35 8.6 9.8)"
        fill={GlossColors.spark}
      />
    </Svg>
  );
}
