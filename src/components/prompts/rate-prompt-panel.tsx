import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { GameColors, Spacing } from '@/constants/theme';
import {
  LATER_ACCESSIBILITY_LABEL,
  LATER_LABEL,
  RATE_ACCESSIBILITY_LABEL,
  RATE_LABEL,
  RATE_PROMPT_BODY_TEXT,
  RATE_PROMPT_TITLE,
} from '@/game-ui/account-model';
import { type RatePromptAnswer } from '@/prompts';

type RatePromptPanelProps = {
  visible: boolean;
  /** RATE, LATER, the close button or Android back: the host closes it and moves on. */
  onDone: (answer: RatePromptAnswer) => void;
};

const ICON_SIZE = 56;

/**
 * RATE WATER SORT, between levels over COMPLETED!: RATE opens the Play Store listing, LATER puts it
 * off. It asks nothing about liking the game and offers no reward (Play's review policy).
 */
export function RatePromptPanel({ visible, onDone }: RatePromptPanelProps) {
  return (
    <GamePanel visible={visible} title={RATE_PROMPT_TITLE} onClose={() => onDone('later')}>
      <MaterialCommunityIcons
        aria-hidden
        name="star"
        size={ICON_SIZE}
        color={GameColors.goldEdge}
      />
      <GameText tone="dark" style={styles.centered}>
        {RATE_PROMPT_BODY_TEXT}
      </GameText>
      <View style={styles.actions}>
        <PillButton
          size="md"
          variant="green"
          icon="star"
          label={RATE_LABEL}
          accessibilityLabel={RATE_ACCESSIBILITY_LABEL}
          onPress={() => onDone('rate')}
        />
        <PillButton
          size="md"
          variant="violet"
          label={LATER_LABEL}
          accessibilityLabel={LATER_ACCESSIBILITY_LABEL}
          onPress={() => onDone('later')}
        />
      </View>
    </GamePanel>
  );
}

const styles = StyleSheet.create({
  centered: {
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
