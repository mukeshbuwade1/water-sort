import { Circle, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { CoinColors, GlassColors, GlossColors, LevelChestColors } from '@/constants/theme';

/**
 * The level chest's shapes, shared by the COMPLETED! art and the Home icon. They are drawn on a
 * 64-unit square: the top part (y 0 to 22) is headroom for the lifted lid and the glow, and the
 * closed chest fills about x 10 to 54 and y 22 to 61. Each part is drawn like the candy coin: a
 * vertical gradient on a darker edge, with a gloss oval and a white spark.
 */

export type LevelChestKind = 'level' | 'big';

/** The art's coordinate space. */
export const CHEST_VIEW_SIZE = 64;
export const CHEST_VIEW_BOX = `0 0 ${CHEST_VIEW_SIZE} ${CHEST_VIEW_SIZE}`;

/** The lid's bottom-left corner, its hinge when it tilts back, as fractions of the art's box. */
export const LID_HINGE = { x: 10 / CHEST_VIEW_SIZE, y: 38 / CHEST_VIEW_SIZE } as const;

/** The glow behind an opened chest: its centre and radius. */
export const GLOW = { cx: 32, cy: 34, r: 30 } as const;

type GradientColors = Readonly<{ top: string; bottom: string; edge: string }>;

/** A chest's face gradient and edge, and its trim (straps, rim and lock) with the trim outline. */
type ChestPalette = Readonly<{ face: GradientColors; trim: string; trimOutline: string }>;

/** The violet level chest has gold trim; the gold big chest has violet trim. */
const PALETTES: Readonly<Record<LevelChestKind, ChestPalette>> = {
  level: { face: LevelChestColors.violet, trim: CoinColors.mid, trimOutline: CoinColors.edge },
  big: {
    face: LevelChestColors.gold,
    trim: LevelChestColors.violet.top,
    trimOutline: LevelChestColors.violet.edge,
  },
};

/** The domed lid: an ellipse's top half over a short band that meets the body at y 38. */
const LID = 'M10 38V30A22 8 0 0 1 54 30V38Z';
const BODY = { x: 10, y: 36, width: 44, height: 22, rx: 4 } as const;
/** The darker edges, drawn this far below the body and the lid. */
const BODY_EDGE_DROP = 3;
const LID_EDGE_DROP = 2;
/** The dark inside along the body's top edge, covered by the closed lid. */
const INSIDE = { x: 12, y: 33, width: 40, height: 5, rx: 1.5 } as const;
/** The gold coins inside, seen once the lid lifts. */
const INSIDE_COINS = [
  { key: 'left', cx: 23, cy: 34, r: 3.2 },
  { key: 'middle', cx: 32, cy: 32.6, r: 3.6 },
  { key: 'right', cx: 41, cy: 34, r: 3.2 },
] as const;
/** The trim straps: on the lid they follow its curve; on the body they are plain bars. */
const LID_STRAPS = ['M18 38V23.83A22 8 0 0 1 23 22.7V38Z', 'M41 38V22.7A22 8 0 0 1 46 23.83V38Z'];
const BODY_STRAP_XS = [18, 41] as const;
const STRAP_WIDTH = 5;
const RIM = { x: 10, y: 35, width: 44, height: 3 } as const;
const LOCK = { x: 27.5, y: 33, width: 9, height: 11, rx: 2 } as const;
const KEYHOLE = 'M31.2 38.6h1.6l.4 3h-2.4z';
const GEM = 'M32 34.4L34.9 38L32 41.6L29.1 38Z';
const TRIM_OUTLINE_WIDTH = 0.8;
/** The edge-coloured outline round the body and lid, so the chest reads on the violet card. */
const FACE_OUTLINE_WIDTH = 1;
/** The big chest's static sparkles: four-point stars round the chest, clear of the lifted lid. */
const SPARKLES = [
  { key: 'left', cx: 7, cy: 30, r: 2.8 },
  { key: 'right', cx: 57.5, cy: 28.5, r: 2.4 },
  { key: 'top', cx: 57, cy: 15.6, r: 2.6 },
] as const;

export function chestPalette(kind: LevelChestKind): ChestPalette {
  return PALETTES[kind];
}

/** A four-point star with curved sides, centred on (cx, cy). */
function sparklePath(cx: number, cy: number, r: number): string {
  return `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`;
}

/** The face gradient (top to bottom) for a chest of `kind`, for a `Defs` block. */
export function ChestFaceGradient({ id, kind }: { id: string; kind: LevelChestKind }) {
  const { face } = chestPalette(kind);
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor={face.top} />
      <Stop offset="1" stopColor={face.bottom} />
    </LinearGradient>
  );
}

/** The big chest's pink gem gradient, for a `Defs` block. */
export function ChestGemGradient({ id }: { id: string }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor={LevelChestColors.gem.top} />
      <Stop offset="1" stopColor={LevelChestColors.gem.bottom} />
    </LinearGradient>
  );
}

function BodyRect({ fill, outline }: { fill: string; outline: string }) {
  return (
    <Rect
      x={BODY.x}
      y={BODY.y}
      width={BODY.width}
      height={BODY.height}
      rx={BODY.rx}
      fill={fill}
      stroke={outline}
      strokeWidth={FACE_OUTLINE_WIDTH}
    />
  );
}

/**
 * The body: its edge, its face, the dark inside with the gold coins along its top (covered by the
 * closed lid) and the trim straps.
 */
export function ChestBodyShapes({ kind, faceId }: { kind: LevelChestKind; faceId: string }) {
  const { face, trim, trimOutline } = chestPalette(kind);
  return (
    <G>
      <G transform={`translate(0 ${BODY_EDGE_DROP})`}>
        <BodyRect fill={face.edge} outline={face.edge} />
      </G>
      <BodyRect fill={`url(#${faceId})`} outline={face.edge} />
      <Rect
        x={INSIDE.x}
        y={INSIDE.y}
        width={INSIDE.width}
        height={INSIDE.height}
        rx={INSIDE.rx}
        fill={LevelChestColors.inside}
      />
      {INSIDE_COINS.map((coin) => (
        <G key={coin.key}>
          <Circle
            cx={coin.cx}
            cy={coin.cy}
            r={coin.r}
            fill={CoinColors.mid}
            stroke={CoinColors.edge}
            strokeWidth={TRIM_OUTLINE_WIDTH}
          />
          <Circle cx={coin.cx - 0.9} cy={coin.cy - 0.9} r={coin.r / 3} fill={CoinColors.light} />
        </G>
      ))}
      {BODY_STRAP_XS.map((x) => (
        <Rect
          key={x}
          x={x}
          y={RIM.y + RIM.height}
          width={STRAP_WIDTH}
          height={BODY.y + BODY.height - RIM.y - RIM.height}
          fill={trim}
          stroke={trimOutline}
          strokeWidth={TRIM_OUTLINE_WIDTH}
        />
      ))}
    </G>
  );
}

type LidShapesProps = {
  kind: LevelChestKind;
  faceId: string;
  /** The gem gradient's id; used by the big chest only. */
  gemId: string;
};

/**
 * The lid: its edge, the domed face, the trim straps and rim, the lock plate on the seam (a
 * keyhole on the level chest, a pink gem on the big chest), and the gloss oval with its spark.
 */
export function ChestLidShapes({ kind, faceId, gemId }: LidShapesProps) {
  const { face, trim, trimOutline } = chestPalette(kind);
  return (
    <G>
      <Path
        d={LID}
        transform={`translate(0 ${LID_EDGE_DROP})`}
        fill={face.edge}
        stroke={face.edge}
        strokeWidth={FACE_OUTLINE_WIDTH}
      />
      <Path
        d={LID}
        fill={`url(#${faceId})`}
        stroke={face.edge}
        strokeWidth={FACE_OUTLINE_WIDTH}
        strokeLinejoin="round"
      />
      {LID_STRAPS.map((d) => (
        <Path
          key={d}
          d={d}
          fill={trim}
          stroke={trimOutline}
          strokeWidth={TRIM_OUTLINE_WIDTH}
          strokeLinejoin="round"
        />
      ))}
      <Rect
        x={RIM.x}
        y={RIM.y}
        width={RIM.width}
        height={RIM.height}
        fill={trim}
        stroke={trimOutline}
        strokeWidth={TRIM_OUTLINE_WIDTH}
      />
      <Rect
        x={LOCK.x}
        y={LOCK.y}
        width={LOCK.width}
        height={LOCK.height}
        rx={LOCK.rx}
        fill={trim}
        stroke={trimOutline}
        strokeWidth={TRIM_OUTLINE_WIDTH}
      />
      {kind === 'big' ? (
        <Path d={GEM} fill={`url(#${gemId})`} stroke={trimOutline} strokeWidth={0.6} />
      ) : (
        <G>
          <Circle cx={32} cy={37.6} r={1.6} fill={LevelChestColors.inside} />
          <Path d={KEYHOLE} fill={LevelChestColors.inside} />
        </G>
      )}
      <Ellipse cx={32} cy={27.6} rx={15} ry={2.4} fill={GlossColors.dome} />
      <Ellipse
        cx={19}
        cy={26.4}
        rx={2.6}
        ry={1.2}
        transform="rotate(-20 19 26.4)"
        fill={GlossColors.spark}
      />
    </G>
  );
}

/** The big chest's three static sparkles. */
export function ChestSparkles() {
  return (
    <G>
      {SPARKLES.map((sparkle) => (
        <Path
          key={sparkle.key}
          d={sparklePath(sparkle.cx, sparkle.cy, sparkle.r)}
          fill={GlassColors.sparkle}
        />
      ))}
    </G>
  );
}
