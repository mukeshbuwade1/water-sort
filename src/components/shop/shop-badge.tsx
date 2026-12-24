import { Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

type ShopBadgeProps = {
  text: string;
};

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    badge: {
      alignSelf: 'flex-start',
      borderRadius: t.radius.chip,
      backgroundColor: t.colors.goldSoft,
      paddingHorizontal: t.space.sm,
    },
  });

/** The Popular or Best value tag beside a pack's coins: a small gold pill. */
export function ShopBadge({ text }: ShopBadgeProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.badge}>
      <Text variant="caption" tone="gold" numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}
