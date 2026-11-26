import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { GlassColors, LiquidColors } from '@/constants/theme';
import { type Bottle, type ColourId } from '@/game';
import { type BottleGeometry } from '@/game-ui/bottle-geometry';
import { POUR_MOVE_MS, POUR_TRANSFER_MS } from '@/game-ui/constants';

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
};

const GLOSS_COLORS = [
  GlassColors.glossLight,
  GlassColors.glossClear,
  GlassColors.glossShade,
] as const;
const GLOSS_LOCATIONS = [0, 0.4, 1] as const;
const GLOSS_START = { x: 0, y: 0.5 };
const GLOSS_END = { x: 1, y: 0.5 };

/** One fill style per liquid colour, indexed by `ColourId`. */
const LIQUID_FILLS = LiquidColors.map(({ color }) => ({ backgroundColor: color }));

/** The size-dependent styles for a bottle; the colours live in the static stylesheet. */
function sizeStyles(geometry: BottleGeometry) {
  const { rim, lip, neck, body, highlight } = geometry;
  return {
    bottle: { width: geometry.width, height: geometry.height },
    lip: { width: lip.width, height: lip.height, borderRadius: lip.radius },
    neck: { width: neck.width, height: neck.height, borderLeftWidth: rim, borderRightWidth: rim },
    body: {
      width: body.width,
      height: body.height,
      borderWidth: rim,
      borderTopLeftRadius: body.topRadius,
      borderTopRightRadius: body.topRadius,
      borderBottomLeftRadius: body.bottomRadius,
      borderBottomRightRadius: body.bottomRadius,
    },
    highlight: {
      left: highlight.left,
      top: highlight.top,
      width: highlight.width,
      height: highlight.height,
      borderRadius: highlight.width / 2,
    },
    meniscus: { height: geometry.meniscus },
    unit: { height: geometry.liquid.unitHeight },
  };
}

/**
 * A glassy milk bottle drawn with plain views: a white lip, a tinted neck and a rounded body with
 * a white rim. Liquid sits in a stack inside the body, which clips it, so it is always edged by
 * the rim and never drawn on the background. A gloss gradient covers the liquid and a highlight
 * strip sits over everything. Purely decorative: the bottle button carries the accessibility.
 */
export function BottleGlass({ geometry, bottle, transfer }: BottleGlassProps) {
  const sizes = sizeStyles(geometry);
  const unitHeight = geometry.liquid.unitHeight;
  const staticCount =
    transfer !== null && transfer.role === 'target'
      ? bottle.length - transfer.moved
      : bottle.length;
  const units = bottle
    .slice(0, Math.max(0, staticCount))
    .map((colour, position) => ({ colour, key: `unit-${position}` }));
  const hasLiquid = units.length > 0 || transfer !== null;

  return (
    <View style={[styles.bottle, sizes.bottle]}>
      <View style={[styles.lip, sizes.lip]} />
      <View style={[styles.neck, sizes.neck]} />
      <View style={[styles.body, sizes.body]}>
        {hasLiquid ? (
          <View style={styles.stack}>
            {units.map((unit) => (
              <View key={unit.key} style={[sizes.unit, LIQUID_FILLS[unit.colour]]} />
            ))}
            {transfer !== null ? (
              <TransferSegment
                key={transfer.id}
                colour={transfer.colour}
                fromHeight={transfer.role === 'source' ? transfer.moved * unitHeight : 0}
                toHeight={transfer.role === 'source' ? 0 : transfer.moved * unitHeight}
              />
            ) : null}
            <LinearGradient
              colors={GLOSS_COLORS}
              locations={GLOSS_LOCATIONS}
              start={GLOSS_START}
              end={GLOSS_END}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.meniscus, sizes.meniscus]} />
          </View>
        ) : null}
        <View style={[styles.highlight, sizes.highlight]} />
      </View>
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
  bottle: {
    alignItems: 'center',
  },
  lip: {
    backgroundColor: GlassColors.rim,
  },
  neck: {
    backgroundColor: GlassColors.glass,
    borderColor: GlassColors.rim,
  },
  body: {
    backgroundColor: GlassColors.glass,
    borderColor: GlassColors.rim,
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
  meniscus: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: GlassColors.meniscus,
  },
  highlight: {
    position: 'absolute',
    backgroundColor: GlassColors.highlight,
  },
});
