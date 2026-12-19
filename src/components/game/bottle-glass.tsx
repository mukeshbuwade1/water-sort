import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { TubeLip } from '@/components/game/tube-lip';
import { GlassColors, LiquidColors, LiquidShades } from '@/constants/theme';
import { type Bottle, type ColourId } from '@/game';
import { type BottleGeometry } from '@/game-ui/bottle-geometry';
import { POUR_MOVE_MS, POUR_TRANSFER_MS } from '@/game-ui/constants';
import { liquidRuns } from '@/game-ui/liquid-runs';
import { useSvgId } from '@/hooks/use-svg-id';

/**
 * The liquid moving during an animated pour. The source drains `moved` units and the target fills
 * by as many, both during the transfer window of the pour.
 */
export type LiquidTransfer = {
  role: 'source' | 'target';
  /** The pour's id, so every pour starts a fresh segment. */
  id: number;
  colour: ColourId;
  moved: number;
};

type BottleGlassProps = {
  geometry: BottleGeometry;
  /** The bottle's units, bottom to top, as they are once the active pour (if one runs) ends. */
  bottle: Bottle;
  transfer: LiquidTransfer | null;
  /** Draws the soft gold glow around the glass. */
  isSelected: boolean;
  /** Fills the lip, for a tube of one colour; otherwise the lip is an outline. */
  isComplete: boolean;
};

const RIM_UNITS = 3;
const GLOW_UNITS = 9;
const STREAK_UNITS = 3;
const LINE_UNITS = 1.6;

/**
 * The gloss across the whole tube, left to right: light, clear, clear, shaded. Strength is set
 * with `stopOpacity`: react-native-svg on Android ignores the alpha of an `rgba()` stop colour.
 */
const GLOSS_STOPS = [
  { offset: '0', color: GlassColors.glossLight, opacity: 0.3 },
  { offset: '0.35', color: GlassColors.glossLight, opacity: 0 },
  { offset: '0.75', color: GlassColors.glossShade, opacity: 0 },
  { offset: '1', color: GlassColors.glossShade, opacity: 0.28 },
] as const;

/** One fill style per liquid colour, indexed by `ColourId`. */
const LIQUID_FILLS = LiquidColors.map(({ color }) => ({ backgroundColor: color }));

/**
 * A test tube: translucent glass with a white outline, reflections and a ring lip, drawn in SVG.
 * The lip is an outline until the tube is complete, then filled teal. The liquid sits in the well (the inside below the lip), a view with a round base that clips
 * it, so it never shows outside the glass. Each run of one colour is one flat block, and a lighter
 * oval caps the top of the liquid, riding up and down with a pour. A gloss gradient covers the
 * whole tube. Purely decorative: the bottle button carries the accessibility.
 */
export function BottleGlass({
  geometry,
  bottle,
  transfer,
  isSelected,
  isComplete,
}: BottleGlassProps) {
  const lipGradientId = useSvgId('lip');
  const glossGradientId = useSvgId('gloss');
  const { width, height, well, shape } = geometry;
  const wellStyle = {
    left: well.left,
    top: well.top,
    width: well.width,
    height: well.height,
    borderBottomLeftRadius: well.bottomRadius,
    borderBottomRightRadius: well.bottomRadius,
  };
  const boxStyle = { width, height };

  return (
    <View style={boxStyle}>
      <Svg width={width} height={height} viewBox={shape.viewBox} style={StyleSheet.absoluteFill}>
        {isSelected ? (
          <Path
            d={shape.outerPath}
            fill="none"
            stroke={GlassColors.selectedGlow}
            strokeWidth={GLOW_UNITS}
            strokeLinejoin="round"
          />
        ) : null}
        <Path d={shape.outerPath} fill={GlassColors.glass} />
      </Svg>
      <View style={[styles.well, wellStyle]}>
        <LiquidStack geometry={geometry} bottle={bottle} transfer={transfer} />
      </View>
      <Svg width={width} height={height} viewBox={shape.viewBox} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={lipGradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={GlassColors.lipTop} />
            <Stop offset="1" stopColor={GlassColors.lipBottom} />
          </SvgGradient>
          <SvgGradient id={glossGradientId} x1="0" y1="0" x2="1" y2="0">
            {GLOSS_STOPS.map((stop) => (
              <Stop
                key={stop.offset}
                offset={stop.offset}
                stopColor={stop.color}
                stopOpacity={stop.opacity}
              />
            ))}
          </SvgGradient>
        </Defs>
        <Path d={shape.outerPath} fill={`url(#${glossGradientId})`} />
        <Path
          d={shape.outerPath}
          fill="none"
          stroke={GlassColors.rim}
          strokeWidth={RIM_UNITS}
          strokeLinejoin="round"
        />
        <Path
          d={shape.highlights.streak}
          fill="none"
          stroke={GlassColors.highlight}
          strokeWidth={STREAK_UNITS}
          strokeLinecap="round"
        />
        <Path
          d={shape.highlights.line}
          stroke={GlassColors.highlightFaint}
          strokeWidth={LINE_UNITS}
          strokeLinecap="round"
        />
        <TubeLip fillGradientId={isComplete ? lipGradientId : undefined} />
      </Svg>
    </View>
  );
}

type LiquidStackProps = Pick<BottleGlassProps, 'geometry' | 'bottle' | 'transfer'>;

/**
 * The liquid in the well, bottom to top: one flat block per run of one colour, the moving segment
 * of an active pour, and the surface oval on top. Not clipped itself, so the oval can rise above
 * the top block; the well clips it.
 */
function LiquidStack({ geometry, bottle, transfer }: LiquidStackProps) {
  const { well, liquid, surface } = geometry;
  const staticCount =
    transfer !== null && transfer.role === 'target'
      ? bottle.length - transfer.moved
      : bottle.length;
  const runs = liquidRuns(bottle, staticCount);
  const topRun = runs.at(-1);
  if (runs.length === 0 && transfer === null) {
    return null;
  }
  return (
    <View style={styles.stack}>
      {runs.map((run) => (
        <View
          key={`run-${run.start}`}
          style={[{ height: run.units * liquid.unitHeight }, LIQUID_FILLS[run.colour]]}
        />
      ))}
      {topRun !== undefined ? (
        <View style={[styles.surface, { top: -surface / 2 }]}>
          <SurfaceOval colour={topRun.colour} width={well.width} height={surface} />
        </View>
      ) : null}
      {transfer !== null ? (
        <TransferSegment
          key={transfer.id}
          colour={transfer.colour}
          fromHeight={transfer.role === 'source' ? transfer.moved * liquid.unitHeight : 0}
          toHeight={transfer.role === 'source' ? 0 : transfer.moved * liquid.unitHeight}
          wellWidth={well.width}
          surface={surface}
        />
      ) : null}
    </View>
  );
}

type SurfaceOvalProps = { colour: ColourId; width: number; height: number };

/** The lighter oval on top of the liquid, `width` by `height` points. */
function SurfaceOval({ colour, width, height }: SurfaceOvalProps) {
  return (
    <Svg width={width} height={height}>
      <Ellipse
        cx={width / 2}
        cy={height / 2}
        rx={width / 2}
        ry={height / 2}
        fill={LiquidShades[colour].surface}
      />
    </Svg>
  );
}

type TransferSegmentProps = {
  colour: ColourId;
  fromHeight: number;
  toHeight: number;
  wellWidth: number;
  /** Height of the surface oval. */
  surface: number;
};

/**
 * The draining or filling top segment, animated across the pour's transfer window, with its own
 * surface oval over the static one. The oval fades out as the segment empties, so a drained
 * source shows the colour below at once, and fades in as a filling target's segment grows.
 */
function TransferSegment({
  colour,
  fromHeight,
  toHeight,
  wellWidth,
  surface,
}: TransferSegmentProps) {
  const height = useSharedValue<number>(fromHeight);

  useEffect(() => {
    height.set(withDelay(POUR_MOVE_MS, withTiming(toHeight, { duration: POUR_TRANSFER_MS })));
  }, [height, toHeight]);

  const segmentStyle = useAnimatedStyle(() => ({ height: height.get() }));
  const ovalStyle = useAnimatedStyle(() => ({
    top: -surface / 2,
    opacity: surface > 0 ? Math.min(1, (2 * height.get()) / surface) : 0,
  }));

  return (
    <>
      <Animated.View style={[LIQUID_FILLS[colour], segmentStyle]} />
      <Animated.View style={[styles.surface, ovalStyle]}>
        <SurfaceOval colour={colour} width={wellWidth} height={surface} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  well: {
    position: 'absolute',
    overflow: 'hidden',
  },
  stack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column-reverse',
  },
  surface: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
