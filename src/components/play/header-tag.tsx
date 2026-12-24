import { Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Header tags are this tall, so they sit beside the level's name without growing the top bar. */
export const HEADER_TAG_HEIGHT = 22;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    tag: {
      height: HEADER_TAG_HEIGHT,
      borderRadius: t.radius.chip,
      paddingHorizontal: t.space.sm,
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.space.xs,
      backgroundColor: t.colors.sunken,
    },
  });

type HeaderTagProps = {
  label: string;
  leading?: ReactNode;
};

/** A small label in a header, such as the level's difficulty or Home's win streak. */
export function HeaderTag({ label, leading }: HeaderTagProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.tag}>
      {leading}
      <Text variant="caption">{label}</Text>
    </View>
  );
}
