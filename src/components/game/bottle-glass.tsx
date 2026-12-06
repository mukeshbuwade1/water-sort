import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from 'react-native-svg';

import { GlassColors, LiquidColors, LiquidShades } from '@/constants/theme';
import { type Bottle, type ColourId } from '@/game';
import {
  type BottleGeometry,
  FLASK_HEIGHT,
  FLASK_HIGHLIGHTS,
  FLASK_LIP,
  FLASK_OUTER_PATH,
  FLASK_WIDTH,
} from '@/game-ui/bottle-geometry';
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
};

const VIEW_BOX = `0 0 ${FLASK_WIDTH} ${FLASK_HEIGHT}`;
const RIM_UNITS = 3;
const GLOW_UNITS = 9;
const STREAK_UNITS = 4;
const SHOULDER_UNITS = 2.5;
const LINE_UNITS = 1.6;

/**
 * The gloss across the whole flask, left to right: light, clear, clear, shaded. Strength is set
 * with `stopOpacity`: react-native-svg on Android ignores the alpha of an `rgba()` stop colour.
 */
const GLOSS_STOPS = [
  { offset: '0', color: GlassColors.glossLight, opacity: 0.38 },
  { offset: '0.35', color: GlassColors.glossLight, opacity: 0 },
  { offset: '0.75', color: GlassColors.glossShade, opacity: 0 },
  { offset: '1', color: GlassColors.glossShade, opacity: 0.32 },
] as const;

/** One fill style per liquid colour, and its lighter band and surface, indexed by `ColourId`. */
const LIQUID_FILLS = LiquidColors.map(({ color }) => ({ backgroundColor: color }));
const BAND_FILLS = LiquidShades.map(({ band }) => ({ backgroundColor: band }));
const SURFACE_FILLS = LiquidShades.map(({ surface }) => ({ backgroundColor: surface }));

/**
 * A Candy Glass flask: translucent glass with a white outline, reflections and a lavender lip,
 * drawn in SVG. The liquid sits in the well (the inside below the shoulders), a view with a round
 * base that clips it, so it never shows outside the glass. Each run of one colour is one block
 * with a light band on top,
 * the top of the liquid a lighter surface, and a gloss gradient covers the whole flask. Purely
 * decorative: the bottle button carries the accessibility.
 */
export function BottleGlass({ geometry, bottle, transfer, isSelected }: BottleGlassProps) {
  const lipGradientId = useSvgId('lip');
  const glossGradientId = useSvgId('gloss');
  const { width, height, well, liquid, band } = geometry;
  const staticCount =
    transfer !== null && transfer.role === 'target'
      ? bottle.length - transfer.moved
      : bottle.length;
  const runs = liquidRuns(bottle, staticCount);
  const topRun = runs.at(-1);
  const hasLiquid = runs.length > 0 || transfer !== null;
  const wellStyle = {
    left: well.left,
    top: well.top,
    width: well.width,
    height: well.height,
    borderBottomLeftRadius: well.bottomRadius,
    borderBottomRightRadius: well.bottomRadius,
  };
  const boxStyle = { width, height };
  const bandStyle = { height: band };

  return (
    <View style={boxStyle}>
      <Svg width={width} height={height} viewBox={VIEW_BOX} style={StyleSheet.absoluteFill}>
        {isSelected ? (
          <Path
            d={FLASK_OUTER_PATH}
            fill="none"
            stroke={GlassColors.selectedGlow}
            strokeWidth={GLOW_UNITS}
            strokeLinejoin="round"
          />
        ) : null}
        <Path d={FLASK_OUTER_PATH} fill={GlassColors.glass} />
      </Svg>
      <View style={[styles.well, wellStyle]}>
        {hasLiquid ? (
          <View style={styles.stack}>
            {runs.map((run) => (
              <View
                key={`run-${run.start}`}
                style={[{ height: run.units * liquid.unitHeight }, LIQUID_FILLS[run.colour]]}>
                <View style={[bandStyle, BAND_FILLS[run.colour]]} />
              </View>
            ))}
            {transfer !== null ? (
              <TransferSegment
                key={transfer.id}
                colour={transfer.colour}
                fromHeight={transfer.role === 'source' ? transfer.moved * liquid.unitHeight : 0}
                toHeight={transfer.role === 'source' ? 0 : transfer.moved * liquid.unitHeight}
              />
            ) : null}
            {transfer === null && topRun !== undefined ? (
              <View style={[styles.surface, bandStyle, SURFACE_FILLS[topRun.colour]]} />
            ) : null}
          </View>
        ) : null}
      </View>
      <Svg width={width} height={height} viewBox={VIEW_BOX} style={StyleSheet.absoluteFill}>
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
        <Path d={FLASK_OUTER_PATH} fill={`url(#${glossGradientId})`} />
        <Path
          d={FLASK_OUTER_PATH}
          fill="none"
          stroke={GlassColors.rim}
          strokeWidth={RIM_UNITS}
          strokeLinejoin="round"
        />
        <Path
          d={FLASK_HIGHLIGHTS.streak}
          fill="none"
          stroke={GlassColors.highlight}
          strokeWidth={STREAK_UNITS}
          strokeLinecap="round"
        />
        <Path
          d={FLASK_HIGHLIGHTS.shoulder}
          fill="none"
          stroke={GlassColors.highlight}
          strokeWidth={SHOULDER_UNITS}
          strokeLinecap="round"
        />
        <Path
          d={FLASK_HIGHLIGHTS.line}
          stroke={GlassColors.highlightFaint}
          strokeWidth={LINE_UNITS}
          strokeLinecap="round"
        />
        <Rect
          x={FLASK_LIP.x}
          y={FLASK_LIP.y}
          width={FLASK_LIP.width}
          height={FLASK_LIP.height}
          rx={FLASK_LIP.radius}
          fill={`url(#${lipGradientId})`}
        />
      </Svg>
    </View>
  );
}

type TransferSegmentProps = {
  colour: ColourId;
  fromHeight: number;
  toHeight: number;
};

/** The draining or filling top segment, animated across the pour's transfer window. */
function TransferSegment({ colour, fromHeight, toHeight }: TransferSegmentProps) {
  const height = useSharedValue<number>(fromHeight);

  useEffect(() => {
    height.set(withDelay(POUR_MOVE_MS, withTiming(toHeight, { duration: POUR_TRANSFER_MS })));
  }, [height, toHeight]);

  const animatedStyle = useAnimatedStyle(() => ({ height: height.get() }));

  return <Animated.View style={[LIQUID_FILLS[colour], animatedStyle]} />;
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
    overflow: 'hidden',
  },
  surface: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
