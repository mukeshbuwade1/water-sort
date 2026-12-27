import { type Theme, useFeedback, useTheme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PlayButtonColors } from '@/constants/theme';

type PlayButtonProps = {
  onPress: () => void;
  /** Read after the label, such as "Starts level 12". */
  accessibilityHint?: string;
  /** Waiting for an ad before the level opens: says so and takes no presses. */
  isBusy?: boolean;
};

const HEIGHT = 60;
const EDGE = 4;
const ICON_SIZE = 22;
const LABEL_SIZE = 22;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    button: {
      height: HEIGHT,
      borderRadius: t.radius.button,
      paddingHorizontal: t.space.xl,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.space.sm,
      backgroundColor: PlayButtonColors.face,
      borderBottomWidth: EDGE,
      borderBottomColor: PlayButtonColors.edge,
    },
    // As the kit's Button: the face moves down onto its edge and the bottom stays put.
    pressed: {
      height: HEIGHT - (EDGE - 1),
      marginBottom: EDGE - 1,
      borderBottomWidth: 1,
      transform: [{ translateY: EDGE - 1 }],
    },
    label: {
      fontFamily: t.fonts.bold,
      fontSize: LABEL_SIZE,
      lineHeight: LABEL_SIZE + 6,
      color: PlayButtonColors.label,
    },
  });

/**
 * Home's Play: the kit Button's shape with its tactile edge, taller and in gold with a play mark, so
 * the one main action can't be mistaken for the violet cards and buttons around it. The kit's
 * Button only comes in the accent colour, which sits too close to the violet behind Home.
 */
export function PlayButton({ onPress, accessibilityHint, isBusy = false }: PlayButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const { trigger } = useFeedback();

  return (
    <Pressable
      onPress={() => {
        trigger('tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={isBusy ? 'Loading an ad' : 'Play'}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy: isBusy, disabled: isBusy }}
      disabled={isBusy}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      {/* Hidden from screen readers by the View, as the kit's Icon is. */}
      <View aria-hidden>
        <Svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24">
          <Path
            d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"
            fill={PlayButtonColors.label}
          />
        </Svg>
      </View>
      <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={theme.maxFontScale}>
        {isBusy ? 'Loading ad' : 'Play'}
      </Text>
    </Pressable>
  );
}
