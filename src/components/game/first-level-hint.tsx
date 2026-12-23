import { Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { LONGEST_FIRST_LEVEL_HINT } from '@/game-ui/first-level-hint';
import { useIsShortScreen } from '@/hooks/use-is-short-screen';

const ICON_SIZE = 20;
const SHORT_ICON_SIZE = 16;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.space.sm,
      paddingVertical: t.space.md,
      paddingHorizontal: t.space.lg,
      borderRadius: t.radius.card,
      backgroundColor: t.colors.accentSoft,
    },
    shortCard: { paddingVertical: t.space.sm, paddingHorizontal: t.space.md },
    textBox: { flex: 1 },
    sizer: { opacity: 0 },
    current: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      justifyContent: 'center',
    },
  });

/**
 * Level 1's coach hint above the board: a bulb and
 * the next thing to do. The longest hint, invisible, sets the card's height at any width and text
 * size, and the current hint is centred over it, so the board never moves as the hint changes. The
 * hint is plain text, read in order before the board, and not announced, since the board already
 * announces each pour. On a short screen the card, its icon and its text shrink.
 */
export function FirstLevelHint({ text }: { text: string }) {
  const styles = useThemedStyles(makeStyles);
  const isShort = useIsShortScreen();
  const variant = isShort ? 'caption' : 'label';

  return (
    <View style={[styles.card, isShort && styles.shortCard]}>
      <Icon name="hint" size={isShort ? SHORT_ICON_SIZE : ICON_SIZE} color="gold" />
      <View style={styles.textBox}>
        <View aria-hidden style={styles.sizer}>
          <Text variant={variant}>{LONGEST_FIRST_LEVEL_HINT}</Text>
        </View>
        <View style={styles.current}>
          <Text variant={variant}>{text}</Text>
        </View>
      </View>
    </View>
  );
}
