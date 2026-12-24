import { LinearGradient } from 'expo-linear-gradient';
import { type PropsWithChildren, useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { GameText } from '@/components/ui/game-text';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { GameColors, Gradients, Layout, Motion, Radius, Shadows, Spacing } from '@/constants/theme';

type GamePanelProps = PropsWithChildren<{
  visible: boolean;
  /** Shown on the ribbon across the top edge. */
  title: string;
  /** Called by the close button, the Android back button and Escape on web. */
  onClose: () => void;
  /**
   * For a panel with a text field: the backdrop pads its bottom by the open keyboard's height, so
   * the panel recentres in the space above it. Padding is used on every platform, because the
   * edge-to-edge Modal on Android does not resize for the keyboard. Off by default.
   */
  avoidKeyboard?: boolean;
  /**
   * Puts the content in a ScrollView inside the card, so a panel taller than the screen scrolls
   * inside its frame. Off by default.
   */
  scrollable?: boolean;
}>;

/** The gold border of a panel frame; result cards use it too. */
export const PANEL_FRAME_BORDER = 4;
const FRAME_BORDER = PANEL_FRAME_BORDER;
const RIBBON_HEIGHT = 48;
/**
 * How far the close button sticks out past the frame's top-right corner. The frame sits inside a
 * wrapper padded by this much so the whole button stays inside a parent (Android ignores touches
 * outside a parent's bounds) and at least 4pt inside a 320pt screen.
 */
const CLOSE_OVERHANG = 12;

/**
 * Modal game panel: dimmed backdrop, gold-bordered violet frame, title ribbon, red close button
 * and a light content card for `children`. Tapping the backdrop does nothing.
 */
export function GamePanel({
  visible,
  title,
  onClose,
  avoidKeyboard = false,
  scrollable = false,
  children,
}: GamePanelProps) {
  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      visible={visible}
      onRequestClose={onClose}>
      {/* The Modal covers the whole window, banner included, so it measures the window's insets. */}
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <KeyboardAvoidingView behavior="padding" enabled={avoidKeyboard} style={styles.backdrop}>
          <GamePanelFrame title={title} scrollable={scrollable} onClose={onClose}>
            {children}
          </GamePanelFrame>
        </KeyboardAvoidingView>
      </SafeAreaProvider>
    </Modal>
  );
}

type GamePanelFrameProps = PropsWithChildren<{
  title: string;
  onClose: () => void;
  /** See `GamePanel`. */
  scrollable?: boolean;
}>;

/**
 * The panel itself, without its Modal and backdrop, for a host that brings its own (the game
 * screen's outcome layer). It pops in on mount; inside GamePanel it is mounted only while the
 * modal shows (Modal does not render hidden children), so the pop-in replays on every open.
 */
export function GamePanelFrame({
  title,
  onClose,
  scrollable = false,
  children,
}: GamePanelFrameProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue<number>(Motion.panelFromScale);
  const opacity = useSharedValue<number>(0);

  useEffect(() => {
    scale.set(withSpring(1));
    opacity.set(withTiming(1, { duration: Motion.panelFadeMs }));
  }, [opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
  }));

  const frameWidth = Math.min(width - 2 * Spacing.three, Layout.panelMaxWidth);
  const sizeStyle = {
    width: frameWidth + 2 * CLOSE_OVERHANG,
    maxHeight: height - insets.top - insets.bottom,
  };

  return (
    <Animated.View style={[styles.wrapper, sizeStyle, animatedStyle]}>
      <View style={styles.frame}>
        <View style={styles.ribbonRow}>
          <LinearGradient colors={Gradients.violet} style={styles.ribbon}>
            <GameText
              variant="heading"
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit>
              {title}
            </GameText>
          </LinearGradient>
        </View>
        {scrollable ? (
          <View style={[styles.card, styles.cardScrollable]}>
            {/* The scroll area fills the card, so content may reach into its padding unclipped. */}
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          </View>
        ) : (
          <View style={styles.card}>{children}</View>
        )}
      </View>
      <View style={styles.close}>
        <RoundIconButton
          variant="red"
          size="sm"
          icon="close-thick"
          accessibilityLabel="Close"
          onPress={onClose}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GameColors.backdrop,
  },
  wrapper: {
    paddingTop: RIBBON_HEIGHT / 2,
    paddingHorizontal: CLOSE_OVERHANG,
  },
  frame: {
    flexShrink: 1,
    paddingTop: Spacing.five,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    borderRadius: Radius.xl,
    borderWidth: FRAME_BORDER,
    borderColor: GameColors.gold,
    backgroundColor: GameColors.panel,
    boxShadow: Shadows.panel,
  },
  ribbonRow: {
    position: 'absolute',
    top: -(RIBBON_HEIGHT / 2 + FRAME_BORDER),
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  ribbon: {
    width: '70%',
    height: RIBBON_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 3,
    borderColor: GameColors.gold,
    boxShadow: Shadows.raised,
  },
  card: {
    flexShrink: 1,
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    backgroundColor: GameColors.panelCard,
  },
  cardScrollable: {
    alignItems: 'stretch',
    padding: 0,
    overflow: 'hidden',
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  close: {
    position: 'absolute',
    top: RIBBON_HEIGHT / 2 - CLOSE_OVERHANG,
    right: 0,
  },
});
