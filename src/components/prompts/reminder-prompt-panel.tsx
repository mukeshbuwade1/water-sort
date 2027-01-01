import { Button, Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import {
  NOT_NOW_LABEL,
  REMIND_ME_LABEL,
  REMINDER_PROMPT_TITLE,
  reminderPromptBody,
} from '@/game-ui/reminders-model';
import { KitPopup } from '@/kit/kit-popup';
import { type ReminderPromptAnswer } from '@/reminders';
import { getRemoteSettings } from '@/remote-settings';

type ReminderPromptPanelProps = {
  visible: boolean;
  /** Remind me, Not now, the close button or Android back: the host closes it and moves on. */
  onDone: (answer: ReminderPromptAnswer) => void;
};

const BADGE_SIZE = 72;
const ICON_SIZE = 36;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    badge: {
      alignSelf: 'center',
      width: BADGE_SIZE,
      height: BADGE_SIZE,
      borderRadius: BADGE_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.goldSoft,
    },
  });

/**
 * Get a reminder?, between levels after the level-3 win (once): Remind me opens Android's
 * notification permission prompt, Not now puts it off (the Reminders switch in Settings stays).
 * It says when the reminders come before Android asks, so the system prompt isn't a surprise.
 */
export function ReminderPromptPanel({ visible, onDone }: ReminderPromptPanelProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <KitPopup visible={visible} title={REMINDER_PROMPT_TITLE} onClose={() => onDone('later')}>
      <View aria-hidden style={styles.badge}>
        <Icon name="calendar" size={ICON_SIZE} color="gold" />
      </View>
      <Text align="center">{reminderPromptBody(getRemoteSettings().reminderHour)}</Text>
      <Button label={REMIND_ME_LABEL} icon="calendar" onPress={() => onDone('allow')} />
      <Button label={NOT_NOW_LABEL} variant="ghost" onPress={() => onDone('later')} />
    </KitPopup>
  );
}
