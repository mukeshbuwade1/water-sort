import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { type IconName } from '@/components/ui/round-icon-button';
import { GameColors, Layout, Radius, Shadows, Spacing } from '@/constants/theme';

type EmptyStateCardProps = {
  icon: IconName;
  title: string;
  message: string;
};

const FRAME_BORDER = 4;
const ICON_SIZE = 64;

/**
 * Static "nothing here yet" card in the GamePanel look: a gold-bordered violet frame around a light
 * card with a large icon, a heading and a message. Screen readers read it as one element.
 */
export function EmptyStateCard({ icon, title, message }: EmptyStateCardProps) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${title}. ${message}`}
      style={styles.frame}>
      <View style={styles.card}>
        <MaterialCommunityIcons name={icon} size={ICON_SIZE} color={GameColors.violetBottom} />
        <GameText variant="heading" tone="dark" style={styles.centered}>
          {title}
        </GameText>
        <GameText tone="dark" style={styles.centered}>
          {message}
        </GameText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    maxWidth: Layout.panelMaxWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    borderRadius: Radius.xl,
    borderWidth: FRAME_BORDER,
    borderColor: GameColors.gold,
    backgroundColor: GameColors.panel,
    boxShadow: Shadows.panel,
  },
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.lg,
    backgroundColor: GameColors.panelCard,
  },
  centered: {
    textAlign: 'center',
  },
});
