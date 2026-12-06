import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type ComponentProps } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Any icon the game can show: the icon-font names, some of which have a Candy Glass glyph. */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/**
 * One stroke of a glyph on a 24-unit grid. `solid` fills the shape with the glyph colour (with
 * `evenOdd`, inner shapes become holes); `slash` is a crossing line that gets a gap cut around it in
 * the background colour, when one is given.
 */
type GlyphPart = Readonly<{ d: string; solid?: boolean; slash?: boolean; evenOdd?: boolean }>;

/** Stroke width on the 24-unit grid; it scales with the icon. */
const STROKE_WIDTH = 2.4;
/** Extra width of the gap cut around a slash. */
const KNOCK_EXTRA = 2.6;

/** A gear outline centred on the 24-unit grid, with outer radius `ro` and root radius `ri`. */
export function gearPath(ro: number, ri: number, teeth: number): string {
  const centre = 12;
  const step = (Math.PI * 2) / teeth;
  const points: string[] = [];
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const angle = tooth * step - Math.PI / 2;
    const corners: readonly (readonly [number, number])[] = [
      [angle - step * 0.32, ri],
      [angle - step * 0.17, ro],
      [angle + step * 0.17, ro],
      [angle + step * 0.32, ri],
    ];
    for (const [theta, radius] of corners) {
      const command = points.length === 0 ? 'M' : 'L';
      const x = (centre + radius * Math.cos(theta)).toFixed(2);
      const y = (centre + radius * Math.sin(theta)).toFixed(2);
      points.push(`${command}${x} ${y}`);
    }
  }
  return `${points.join(' ')} Z`;
}

const SLASH: GlyphPart = { d: 'M3.5 3.5l17 17', slash: true };
const SPEAKER: GlyphPart = { d: 'M4 9.4h3.2L12 5.8v12.4l-4.8-3.6H4z', solid: true };
const NOTE: readonly GlyphPart[] = [
  { d: 'M9 17.5V6.5l10-2.5v11' },
  { d: 'M9 17.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0', solid: true },
  { d: 'M19 15a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0', solid: true },
];
const PHONE: readonly GlyphPart[] = [
  {
    d: 'M9 4.5h6a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 18V6A1.5 1.5 0 0 1 9 4.5z',
  },
  { d: 'M4 9v6M20 9v6' },
];
const PLUS: readonly GlyphPart[] = [{ d: 'M12 5v14M5 12h14' }];
const CALENDAR_STAR: readonly GlyphPart[] = [
  { d: 'M6 5.5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2z' },
  { d: 'M8.5 3.5v4M15.5 3.5v4' },
  { d: 'M4 9.5h16' },
  {
    d: 'M12 12.3l.73 1.99 2.12.08-1.66 1.32.57 2.04L12 16.55l-1.76 1.18.57-2.04-1.66-1.32 2.12-.08z',
    solid: true,
  },
];

/**
 * The Candy Glass glyphs: rounded strokes in one weight, drawn in place of these icon-font names.
 * Every other name falls back to the icon font.
 */
const CANDY_GLYPHS: Partial<Record<IconName, readonly GlyphPart[]>> = {
  cog: [
    {
      d: `${gearPath(9.4, 7.1, 8)} M15.6 12a3.6 3.6 0 1 1-7.2 0a3.6 3.6 0 1 1 7.2 0Z`,
      solid: true,
      evenOdd: true,
    },
  ],
  'home-variant': [
    { d: 'M4 11 12 4.5 20 11v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5z' },
  ],
  'undo-variant': [{ d: 'M9 5.5 4.5 10 9 14.5' }, { d: 'M5 10h9.5a5 5 0 0 1 0 10H12' }],
  restart: [{ d: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3' }, { d: 'M19.6 3.8v4.6H15' }],
  'bottle-tonic-plus': [
    { d: 'M9.5 3h5' },
    {
      d: 'M10.6 3.2v3.1c-2.2.9-3.9 2.6-3.9 5V19a2 2 0 0 0 2 2h6.6a2 2 0 0 0 2-2v-7.7c0-2.4-1.7-4.1-3.9-5V3.2z',
    },
    { d: 'M12 12v5.6M9.2 14.8h5.6' },
  ],
  storefront: [
    { d: 'M5.5 8.5h13l-1.1 11a1.6 1.6 0 0 1-1.6 1.5H8.2a1.6 1.6 0 0 1-1.6-1.5z' },
    { d: 'M9 8.5V7a3 3 0 0 1 6 0v1.5' },
  ],
  account: [
    { d: 'M15.5 8.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0' },
    { d: 'M5 20.5c.9-3.7 3.7-5.7 7-5.7s6.1 2 7 5.7z' },
  ],
  play: [
    {
      d: 'M8.5 5.2v13.6a.8.8 0 0 0 1.2.7l10.3-6.8a.8.8 0 0 0 0-1.4L9.7 4.5a.8.8 0 0 0-1.2.7z',
      solid: true,
    },
  ],
  'advertisements-off': [
    {
      d: 'M5 6h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 6z',
    },
    { d: 'M7 15l2-6 2 6M7.7 13.1h2.6' },
    { d: 'M13.2 9v6h1.2a3 3 0 0 0 0-6z' },
    SLASH,
  ],
  'volume-high': [
    SPEAKER,
    { d: 'M15.5 9.2a4 4 0 0 1 0 5.6' },
    { d: 'M18.2 6.6a7.6 7.6 0 0 1 0 10.8' },
  ],
  'volume-off': [SPEAKER, { d: 'M15.5 9.5l5 5M20.5 9.5l-5 5' }],
  music: NOTE,
  'music-off': [...NOTE, SLASH],
  vibrate: PHONE,
  'vibrate-off': [...PHONE, SLASH],
  'close-thick': [{ d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }],
  plus: PLUS,
  'plus-thick': PLUS,
  'calendar-star': CALENDAR_STAR,
  'check-bold': [{ d: 'M5.5 12.5l4.2 4.2 8.8-9.4' }],
};

/** Whether `name` is drawn with a Candy Glass glyph rather than the icon font. */
export function hasCandyGlyph(name: IconName): boolean {
  return CANDY_GLYPHS[name] !== undefined;
}

type GameIconProps = {
  name: IconName;
  /** Width and height in points. */
  size: number;
  color: string;
  /** The colour behind the icon; when set, a slash glyph gets a gap cut around it. */
  knockColor?: string;
};

/**
 * One game icon: its Candy Glass glyph when it has one (rounded strokes, scaled to `size`), and the
 * icon-font glyph otherwise. Decorative: whatever shows it carries the label.
 */
export function GameIcon({ name, size, color, knockColor }: GameIconProps) {
  const glyph = CANDY_GLYPHS[name];
  if (glyph === undefined) {
    return <MaterialCommunityIcons aria-hidden name={name} size={size} color={color} />;
  }
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      {glyph.map((part) => [
        part.slash === true && knockColor !== undefined ? (
          <Path
            key={`${part.d}-knock`}
            d={part.d}
            fill="none"
            stroke={knockColor}
            strokeWidth={STROKE_WIDTH + KNOCK_EXTRA}
            strokeLinecap="round"
          />
        ) : null,
        <Path
          key={part.d}
          d={part.d}
          fill={part.solid === true ? color : 'none'}
          fillRule={part.evenOdd === true ? 'evenodd' : 'nonzero'}
          stroke={color}
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
        />,
      ])}
    </Svg>
  );
}
