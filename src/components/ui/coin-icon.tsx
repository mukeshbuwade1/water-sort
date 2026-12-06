import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { CoinColors, GlossColors } from '@/constants/theme';
import { useSvgId } from '@/hooks/use-svg-id';

type CoinIconProps = {
  /** Width and height in points. */
  size: number;
};

/** The embossed "C": an open circle centred on the coin face, gap to the right. */
const C_PATH = 'M15.05 7.9A4.6 4.6 0 1 0 15.05 14.7';

/**
 * The candy gold coin: a domed gold disc on a darker edge, an inner ring, an embossed "C" and a
 * white spark. Decorative, so it is hidden from screen readers; whatever shows it carries the label.
 */
export function CoinIcon({ size }: CoinIconProps) {
  const gradientId = useSvgId('coin');
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <RadialGradient id={gradientId} cx="35%" cy="30%" r="80%">
          <Stop offset="0" stopColor={CoinColors.light} />
          <Stop offset="0.55" stopColor={CoinColors.mid} />
          <Stop offset="1" stopColor={CoinColors.dark} />
        </RadialGradient>
      </Defs>
      <Circle cx={12} cy={12.5} r={10} fill={CoinColors.edge} />
      <Circle cx={12} cy={11.3} r={10} fill={`url(#${gradientId})`} />
      <Circle cx={12} cy={11.3} r={6.8} fill="none" stroke={CoinColors.ring} strokeWidth={1} />
      <Path
        d={C_PATH}
        fill="none"
        stroke={CoinColors.embossLight}
        strokeWidth={2.6}
        strokeLinecap="round"
        transform="translate(0.6 0.7)"
      />
      <Path
        d={C_PATH}
        fill="none"
        stroke={CoinColors.emboss}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <Ellipse
        cx={8.2}
        cy={6.9}
        rx={3}
        ry={1.5}
        transform="rotate(-32 8.2 6.9)"
        fill={GlossColors.spark}
      />
    </Svg>
  );
}
