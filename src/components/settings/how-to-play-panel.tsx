import { Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { HOW_TO_PLAY_STEPS } from '@/game-ui/first-level-hint';
import { KitPopup } from '@/kit/kit-popup';

type HowToPlayPanelProps = {
  visible: boolean;
  /** The close button, Android back and Escape. */
  onClose: () => void;
};

const STEP_NUMBER_SIZE = 24;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    steps: { gap: t.space.md },
    step: { flexDirection: 'row', alignItems: 'flex-start', gap: t.space.md },
    stepNumber: {
      width: STEP_NUMBER_SIZE,
      height: STEP_NUMBER_SIZE,
      borderRadius: STEP_NUMBER_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.accentSoft,
    },
    stepText: { flex: 1, paddingTop: 2 },
  });

/**
 * How to play, opened from Settings: the three steps of the game, each with its number. Screen
 * readers read each step as one line. Level 1's coach hint teaches the same steps on the board.
 */
export function HowToPlayPanel({ visible, onClose }: HowToPlayPanelProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <KitPopup visible={visible} title="How to play" onClose={onClose}>
      <View style={styles.steps}>
        {HOW_TO_PLAY_STEPS.map((step, index) => (
          <View
            key={step}
            style={styles.step}
            accessible
            accessibilityLabel={`Step ${index + 1}: ${step}`}>
            <View style={styles.stepNumber}>
              <Text variant="label" tone="accent">
                {String(index + 1)}
              </Text>
            </View>
            <Text variant="body" style={styles.stepText}>
              {step}
            </Text>
          </View>
        ))}
      </View>
    </KitPopup>
  );
}
