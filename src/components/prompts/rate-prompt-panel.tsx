import { Button, Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import {
  LATER_LABEL,
  RATE_ACCESSIBILITY_LABEL,
  RATE_LABEL,
  RATE_PROMPT_BODY_TEXT,
  RATE_PROMPT_TITLE,
} from '@/game-ui/account-model';
import { KitPopup } from '@/kit/kit-popup';
import { type RatePromptAnswer } from '@/prompts';

type RatePromptPanelProps = {
  visible: boolean;
  /** Rate, Later, the close button or Android back: the host closes it and moves on. */
  onDone: (answer: RatePromptAnswer) => void;
};

const BADGE_SIZE = 72;
const STAR_SIZE = 36;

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
 * Rate Water Sort, between levels over the level complete popup: Rate opens the Play Store
 * listing, Later puts it off. It asks nothing about liking the game and offers no reward (Play's
 * review policy).
 */
export function RatePromptPanel({ visible, onDone }: RatePromptPanelProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <KitPopup visible={visible} title={RATE_PROMPT_TITLE} onClose={() => onDone('later')}>
      <View aria-hidden style={styles.badge}>
        <Icon name="star" size={STAR_SIZE} color="gold" filled />
      </View>
      <Text align="center">{RATE_PROMPT_BODY_TEXT}</Text>
      <Button
        label={RATE_LABEL}
        icon="star"
        accessibilityHint={RATE_ACCESSIBILITY_LABEL}
        onPress={() => onDone('rate')}
      />
      <Button label={LATER_LABEL} variant="ghost" onPress={() => onDone('later')} />
    </KitPopup>
  );
}
