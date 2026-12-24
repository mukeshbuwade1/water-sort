import { Icon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';

type NoteLineProps = {
  text: string;
  /** Announce the text when it appears or changes: for notices, not for the standing notes. */
  announce?: boolean;
};

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.space.sm,
      paddingHorizontal: t.space.xs,
    },
    text: {
      flexShrink: 1,
    },
  });

/**
 * One line of help under a list or button, in the house style: why sign-in is off, a failed
 * action's notice, or a page that would not open. It is read as one element.
 */
export function NoteLine({ text, announce = false }: NoteLineProps) {
  const styles = useThemedStyles(makeStyles);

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
      <Icon name="info" size={18} color="textMuted" />
      <Text variant="label" tone="muted" style={styles.text}>
        {text}
      </Text>
    </View>
  );
}
