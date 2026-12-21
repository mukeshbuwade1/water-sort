import { useTheme } from '@mukeshbuwade1/game-ui';
import { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';

/**
 * The art of the level complete popup, shared with Word Search's: gold light rays, a glossy reward
 * star and a twinkle. All of it is decorative, so none of it is read by screen readers.
 */

const RAYS_BOX = 320;
const RAY_COUNT = 20;
const GLOW_RADIUS = 110;

// Wedges of light around the centre: each covers half its slot, leaving equal gaps.
const RAYS_PATH = (() => {
  const centre = RAYS_BOX / 2;
  const slot = (2 * Math.PI) / RAY_COUNT;
  let path = '';
  for (let index = 0; index < RAY_COUNT; index += 1) {
    const from = index * slot;
    const to = from + slot / 2;
    const x1 = (centre + centre * Math.cos(from)).toFixed(1);
    const y1 = (centre + centre * Math.sin(from)).toFixed(1);
    const x2 = (centre + centre * Math.cos(to)).toFixed(1);
    const y2 = (centre + centre * Math.sin(to)).toFixed(1);
    path += `M${centre} ${centre}L${x1} ${y1}L${x2} ${y2}Z`;
  }
  return path;
})();

/** Gradient ids are global on web, so each drawing needs its own; useId() contains colons. */
function useSvgId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/** Gold light rays and a soft glow, fading out from the centre. */
export function CelebrationRays({ size = RAYS_BOX }: { size?: number }) {
  const { colors } = useTheme();
  const raysId = useSvgId('rays');
  const glowId = useSvgId('glow');
  const centre = RAYS_BOX / 2;

  return (
    <Svg aria-hidden width={size} height={size} viewBox={`0 0 ${RAYS_BOX} ${RAYS_BOX}`}>
      <Defs>
        <RadialGradient
          id={raysId}
          cx={centre}
          cy={centre}
          r={centre}
          gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.gold} stopOpacity={0.26} />
          <Stop offset="0.45" stopColor={colors.gold} stopOpacity={0.12} />
          <Stop offset="0.7" stopColor={colors.gold} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient
          id={glowId}
          cx={centre}
          cy={centre}
          r={GLOW_RADIUS}
          gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.gold} stopOpacity={0.32} />
          <Stop offset="1" stopColor={colors.gold} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Path d={RAYS_PATH} fill={`url(#${raysId})`} />
      <Circle cx={centre} cy={centre} r={GLOW_RADIUS} fill={`url(#${glowId})`} />
    </Svg>
  );
}

// A chunky five-point star (inner radius half the outer) on a 100 × 100 box. A thick round-joined
// stroke in the fill colour rounds its points.
const STAR_POINTS =
  '50,8 62.9,34.2 91.9,38.4 70.9,58.8 75.9,87.6 50,74 24.1,87.6 29.1,58.8 8.1,38.4 37.1,34.2';
const STAR_STROKE = 10;
/** The bevel under the star shows this far below it. */
const BEVEL_DROP = 6;
/** The top of an earned star's gradient: a pale gold, lighter than any theme colour. */
const STAR_HIGHLIGHT = '#FFF1C2';
const SHINE = '#FFFFFF';

/** A reward star: rounded points, a darker bevel under it and a glossy highlight when earned. */
export function RewardStar({ size = 48, filled = true }: { size?: number; filled?: boolean }) {
  const { colors } = useTheme();
  const gradientId = useSvgId('reward-star');
  const face = filled ? `url(#${gradientId})` : colors.line;
  const bevel = filled ? colors.goldEdge : colors.canvas;

  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={STAR_HIGHLIGHT} />
          <Stop offset="0.5" stopColor={colors.gold} />
          <Stop offset="1" stopColor={colors.goldEdge} />
        </LinearGradient>
      </Defs>
      <Polygon
        points={STAR_POINTS}
        transform={`translate(0 ${BEVEL_DROP})`}
        fill={bevel}
        stroke={bevel}
        strokeWidth={STAR_STROKE}
        strokeLinejoin="round"
      />
      <Polygon
        points={STAR_POINTS}
        fill={face}
        stroke={face}
        strokeWidth={STAR_STROKE}
        strokeLinejoin="round"
      />
      {filled ? (
        <Ellipse
          cx={35}
          cy={33}
          rx={8}
          ry={4.5}
          transform="rotate(-35 35 33)"
          fill={SHINE}
          opacity={0.8}
        />
      ) : null}
    </Svg>
  );
}

/** A four-point twinkle. */
export function Sparkle({ size = 16, color }: { size?: number; color: string }) {
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2C12.8 8.5 15.5 11.2 22 12C15.5 12.8 12.8 15.5 12 22C11.2 15.5 8.5 12.8 2 12C8.5 11.2 11.2 8.5 12 2Z"
        fill={color}
      />
    </Svg>
  );
}
