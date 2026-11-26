import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Shadows, Spacing } from '@/constants/theme';
import { type Tier } from '@/game';

type TierBadgeProps = {
  tier: Tier;
  isBonus: boolean;
};

/** Pill text and the spoken name for each tier. */
const TIER_TEXT: Record<Tier, { pill: string; spoken: string }> = {
  easy: { pill: 'EASY', spoken: 'Easy' },
  medium: { pill: 'MEDIUM', spoken: 'Medium' },
  hard: { pill: 'HARD', spoken: 'Hard' },
  pro: { pill: 'PRO', spoken: 'Pro' },
};

const PILL_MIN_HEIGHT = 24;
const PILL_BORDER = 2;
const STAR_SIZE = 14;

/**
 * The level's difficulty under the top bar: an ink-and-gold tier pill, plus a gold BONUS pill on
 * bonus levels. The tier text is the cue, not the colour. Screen readers read the row as one
 * element, for example "Difficulty: Hard, bonus level".
 */
export function TierBadge({ tier, isBonus }: TierBadgeProps) {
  const text = TIER_TEXT[tier];
  const label = `Difficulty: ${text.spoken}${isBonus ? ', bonus level' : ''}`;

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label} style={styles.row}>
      <View style={[styles.pill, styles.tierPill]}>
        <GameText variant="label" numberOfLines={1}>
          {text.pill}
        </GameText>
      </View>
      {isBonus ? (
        <View style={[styles.pill, styles.bonusPill]}>
          <MaterialCommunityIcons name="star" size={STAR_SIZE} color={GameColors.ink} />
          <GameText variant="label" tone="dark" numberOfLines={1}>
            BONUS
          </GameText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pill: {
    minHeight: PILL_MIN_HEIGHT,
    paddingHorizontal: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    borderRadius: Radius.pill,
    borderWidth: PILL_BORDER,
    boxShadow: Shadows.raised,
  },
  tierPill: {
    borderColor: GameColors.gold,
    backgroundColor: GameColors.ink,
  },
  bonusPill: {
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.gold,
  },
});
