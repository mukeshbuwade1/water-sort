import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FlameColors, GlossColors } from '@/constants/theme';
import { useSvgId } from '@/hooks/use-svg-id';

type FlameIconProps = {
  /** Width and height in points. */
  size: number;
};

/** The flame is drawn on a 24-unit square. */
const VIEW_BOX = '0 0 24 24';
/** The outer flame: a tall tongue with a small lobe on the left. */
const OUTER =
  'M12 2.6c.7 3.3 3.2 5 4.8 7.4 1.4 2.1 2 4.2 1.5 6.3-.7 3.1-3.3 5.2-6.3 5.2s-5.6-2.1-6.3-5.2c-.4-1.9.1-3.8 1.3-5.5.4 1.3 1.2 2.2 2.3 2.7-.3-3.9 1.2-7.6 2.7-10.9z';
/** The inner flame: a rounded drop in the lower half, leaning a little to the right at its tip. */
const INNER =
  'M12.4 10.9c.4 2 2.9 3.3 2.9 6.2 0 2-1.5 3.6-3.3 3.6s-3.3-1.6-3.3-3.5c0-1.3.6-2.3 1.4-3 .1.8.5 1.4 1.1 1.7-.2-1.8.4-3.6 1.2-5z';
/** The darker edge under the flame, drawn this far below it. */
const EDGE_DROP = 1;

/**
 * The win streak's candy flame, drawn like the candy coin: a darker edge under an orange outer
 * flame with a vertical gradient, a pale yellow inner flame and a white glint. Decorative, so it is
 * hidden from screen readers; whatever shows it carries the label.
 */
export function FlameIcon({ size }: FlameIconProps) {
  const outerId = useSvgId('flame-outer');
  const innerId = useSvgId('flame-inner');

  return (
    <Svg aria-hidden width={size} height={size} viewBox={VIEW_BOX}>
      <Defs>
        <LinearGradient id={outerId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={FlameColors.outerTop} />
          <Stop offset="1" stopColor={FlameColors.outerBottom} />
        </LinearGradient>
        <LinearGradient id={innerId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={FlameColors.innerTop} />
          <Stop offset="1" stopColor={FlameColors.innerBottom} />
        </LinearGradient>
      </Defs>
      <G transform={`translate(0 ${EDGE_DROP})`}>
        <Path d={OUTER} fill={FlameColors.edge} />
      </G>
      <Path d={OUTER} fill={`url(#${outerId})`} />
      <Path d={INNER} fill={`url(#${innerId})`} />
      <Ellipse
        cx={10.9}
        cy={8.6}
        rx={0.9}
        ry={1.9}
        transform="rotate(18 10.9 8.6)"
        fill={GlossColors.spark}
      />
    </Svg>
  );
}
