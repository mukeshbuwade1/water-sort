import { Icon, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** A point in window coordinates. */
export type WindowPoint = Readonly<{ x: number; y: number }>;

const SIZE = 44;
const ICON_SIZE = 22;
const FROM_SCALE = 2.4;
const FLIGHT_MS = 650;

type RewardFlyInProps = {
  /** The centre of the button the gift flies into. */
  target: WindowPoint;
  /** Runs once the gift has landed. */
  onArrive: () => void;
};

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    gift: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: SIZE,
      height: SIZE,
      borderRadius: SIZE / 2,
      backgroundColor: t.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

/**
 * The closing daily reward popup's gift: it starts large in the middle of the screen, where the
 * popup was, and arcs into Home's daily reward button, shrinking as it goes. It covers Home without
 * taking touches and is drawn only during the flight.
 */
export function RewardFlyIn({ target, onArrive }: RewardFlyInProps) {
  const styles = useThemedStyles(makeStyles);
  const { width, height } = useWindowDimensions();
  const layerRef = useRef<ViewInstance>(null);
  const [origin, setOrigin] = useState<WindowPoint | null>(null);
  const progress = useSharedValue(0);

  // The layer's own place in the window, so the window points can be drawn inside it.
  function measureLayer() {
    layerRef.current?.measureInWindow((x, y) => setOrigin({ x, y }));
  }

  const from = { x: width / 2, y: height / 2 };
  const to = origin === null ? from : { x: target.x - origin.x, y: target.y - origin.y };
  const start = origin === null ? from : { x: from.x - origin.x, y: from.y - origin.y };

  useEffect(() => {
    if (origin === null) {
      return;
    }
    progress.set(
      withTiming(1, { duration: FLIGHT_MS, easing: Easing.inOut(Easing.cubic) }, (finished) => {
        if (finished) {
          scheduleOnRN(onArrive);
        }
      }),
    );
  }, [onArrive, origin, progress]);

  const giftStyle = useAnimatedStyle(() => {
    const p = progress.get();
    // The vertical move eases in more slowly than the sideways one, so the path curves up and over.
    const yProgress = p * p;
    return {
      opacity: origin === null ? 0 : interpolate(p, [0, 0.85, 1], [1, 1, 0.6]),
      transform: [
        { translateX: start.x + (to.x - start.x) * p - SIZE / 2 },
        { translateY: start.y + (to.y - start.y) * yProgress - SIZE / 2 },
        { scale: interpolate(p, [0, 1], [FROM_SCALE, 1]) },
      ],
    };
  });

  return (
    <View
      ref={layerRef}
      collapsable={false}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={measureLayer}>
      <Animated.View style={[styles.gift, giftStyle]}>
        <Icon name="gift" size={ICON_SIZE} color="text" />
      </Animated.View>
    </View>
  );
}
