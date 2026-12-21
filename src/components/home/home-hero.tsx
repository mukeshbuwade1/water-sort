import { Chip, Icon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { isStreakShown, streakCounterLabel, streakValueText } from '@/game-ui/win-streak-model';
import { useWinStreak } from '@/hooks/use-player';

/** The app icon, the game's logo. */
const LOGO = require('@/assets/images/icon.png');
/** The kit Home's logo size. */
const LOGO_SIZE = 88;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    hero: { alignItems: 'center', gap: t.space.sm, paddingVertical: t.space.md },
    title: { alignItems: 'center' },
    logo: {
      width: LOGO_SIZE,
      height: LOGO_SIZE,
      borderRadius: t.radius.card + 4,
      borderBottomWidth: 4,
      borderBottomColor: t.colors.edgeShade,
      overflow: 'hidden',
    },
    logoImage: { width: '100%', height: '100%' },
  });

/**
 * The top of Home, laid out like the kit's Home: the app icon, the game's name and, while the
 * player has a win streak, a flame chip with it. The name is one heading, "Water Sort: Liquid
 * Color"; the logo is decorative.
 */
export function HomeHero() {
  const styles = useThemedStyles(makeStyles);
  const winStreak = useWinStreak();

  return (
    <View style={styles.hero}>
      <View style={styles.logo} aria-hidden>
        <Image source={LOGO} contentFit="cover" style={styles.logoImage} />
      </View>
      <View
        style={styles.title}
        accessible
        accessibilityRole="header"
        accessibilityLabel="Water Sort: Liquid Color">
        <Text variant="display">Water Sort</Text>
        <Text variant="label" tone="muted">
          Liquid Color
        </Text>
      </View>
      {isStreakShown(winStreak) ? (
        <View accessible accessibilityLabel={streakCounterLabel(winStreak)}>
          <Chip
            label={`${streakValueText(winStreak)} win streak`}
            leading={<Icon name="flame" size={16} color="gold" filled />}
          />
        </View>
      ) : null}
    </View>
  );
}
