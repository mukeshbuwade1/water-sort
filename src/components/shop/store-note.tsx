import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Spacing } from '@/constants/theme';

type StoreNoteProps = {
  text: string;
};

const ICON_SIZE = 18;

/** Why the Shop's items show as unavailable, above the grid. Announced politely when it appears. */
export function StoreNote({ text }: StoreNoteProps) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      accessibilityLiveRegion="polite"
      style={styles.row}>
      <MaterialCommunityIcons
        name="information-outline"
        size={ICON_SIZE}
        color={GameColors.white}
      />
      <GameText variant="label" style={styles.text}>
        {text}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  text: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
