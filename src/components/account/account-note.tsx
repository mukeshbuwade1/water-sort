import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Spacing } from '@/constants/theme';
import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';

type AccountNoteProps = {
  text: string;
  /** Announce the text when it appears or changes: for notices, not for the standing notes. */
  announce?: boolean;
};

const ICON_SIZE = 18;

/**
 * One centred line of help under an account button, on the light panel card: why sign-in is off
 * (U1, U2), a failed action's notice (Table M), or a failed Play Store open.
 */
export function AccountNote({ text, announce = false }: AccountNoteProps) {
  useEffect(() => {
    if (announce) {
      announceAfterCurrentSpeech(text);
    }
  }, [announce, text]);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      accessibilityLiveRegion="polite"
      style={styles.row}>
      <MaterialCommunityIcons
        aria-hidden
        name="information-outline"
        size={ICON_SIZE}
        color={GameColors.violetBottom}
      />
      <GameText variant="label" tone="dark" style={styles.text}>
        {text}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  text: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
