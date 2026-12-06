import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { ChestColors, CoinColors, GlossColors } from '@/constants/theme';
import { useSvgId } from '@/hooks/use-svg-id';

type TreasureChestIconProps = {
  /** Width and height in points. */
  size: number;
};

/** The chest is drawn on a 48-unit square. The lid is the top half of an ellipse on the body. */
const VIEW_BOX = '0 0 48 48';
const LID = 'M6 22V18A18 10 0 0 1 42 18V22Z';
const BODY = { x: 6, y: 22, width: 36, height: 20, rx: 3 } as const;
/** The darker edge under the chest, drawn this far below it. */
const EDGE_DROP = 3;
/** The gold straps: on the lid they follow its curve; on the body they are plain bars. */
const LID_STRAPS = ['M11 22V11.08A18 10 0 0 1 15 9.34V22Z', 'M33 22V9.34A18 10 0 0 1 37 11.08V22Z'];
const BODY_STRAP_XS = [11, 33] as const;
const STRAP_WIDTH = 4;
const GOLD_OUTLINE = 1;

/**
 * The daily reward's treasure chest, drawn like the candy coin: a wooden body and domed lid with a
 * vertical gradient, on a darker edge, with gold straps, a gold lock plate and a white glint.
 * Decorative, so it is hidden from screen readers; the tile that shows it carries the label.
 */
export function TreasureChestIcon({ size }: TreasureChestIconProps) {
  const woodId = useSvgId('chest-wood');
  const wood = `url(#${woodId})`;

  return (
    <Svg aria-hidden width={size} height={size} viewBox={VIEW_BOX}>
      <Defs>
        <LinearGradient id={woodId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={ChestColors.woodTop} />
          <Stop offset="1" stopColor={ChestColors.woodBottom} />
        </LinearGradient>
      </Defs>
      <G transform={`translate(0 ${EDGE_DROP})`}>
        <Path d={LID} fill={ChestColors.edge} />
        <ChestBody fill={ChestColors.edge} />
      </G>
      <ChestBody fill={wood} />
      <Path d={LID} fill={wood} />
      <Rect x={BODY.x} y={BODY.y - 1} width={BODY.width} height={2} fill={ChestColors.edge} />
      {LID_STRAPS.map((d) => (
        <Path
          key={d}
          d={d}
          fill={CoinColors.mid}
          stroke={CoinColors.edge}
          strokeWidth={GOLD_OUTLINE}
          strokeLinejoin="round"
        />
      ))}
      {BODY_STRAP_XS.map((x) => (
        <Rect
          key={x}
          x={x}
          y={BODY.y + 1}
          width={STRAP_WIDTH}
          height={BODY.height - 1}
          fill={CoinColors.mid}
          stroke={CoinColors.edge}
          strokeWidth={GOLD_OUTLINE}
        />
      ))}
      <Rect
        x={20}
        y={17}
        width={8}
        height={11}
        rx={2}
        fill={CoinColors.mid}
        stroke={CoinColors.edge}
        strokeWidth={GOLD_OUTLINE}
      />
      <Circle cx={24} cy={21.5} r={1.6} fill={ChestColors.edge} />
      <Path d="M23.2 22.5h1.6l.4 3h-2.4z" fill={ChestColors.edge} />
      <Ellipse
        cx={19.5}
        cy={12}
        rx={3.2}
        ry={1.4}
        transform="rotate(-18 19.5 12)"
        fill={GlossColors.spark}
      />
    </Svg>
  );
}

function ChestBody({ fill }: { fill: string }) {
  return (
    <Rect x={BODY.x} y={BODY.y} width={BODY.width} height={BODY.height} rx={BODY.rx} fill={fill} />
  );
}
