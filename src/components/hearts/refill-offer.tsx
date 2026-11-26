import { AccessibilityInfo, StyleSheet } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { REFILL_LIVES_COST_COINS } from '@/constants/economy';
import {
  REFILL_DONE_ANNOUNCEMENT,
  refillAccessibilityLabel,
  type RefillState,
} from '@/game-ui/hearts-model';
import { buyLivesRefill } from '@/player/actions';
import { groupThousands } from '@/utils/format';

/**
 * The REFILL purchase both hearts panels run: buys a full refill and, when it went through,
 * announces it. Returns false when nothing was bought (short of coins, or hearts already full).
 */
export function buyRefillAndAnnounce(): boolean {
  if (!buyLivesRefill()) {
    return false;
  }
  AccessibilityInfo.announceForAccessibility(REFILL_DONE_ANNOUNCEMENT);
  return true;
}

type RefillOfferProps = {
  refillState: RefillState;
  coins: number;
  onRefill: () => void;
};

/**
 * REFILL with its price. It is enabled only when the player can afford it; when they are short,
 * it is dimmed and their balance shows under it.
 */
export function RefillOffer({ refillState, coins, onRefill }: RefillOfferProps) {
  return (
    <>
      <PillButton
        size="md"
        icon="heart-plus"
        label={`REFILL ${groupThousands(REFILL_LIVES_COST_COINS)}`}
        accessibilityLabel={refillAccessibilityLabel(refillState)}
        disabled={refillState !== 'affordable'}
        onPress={onRefill}
      />
      {refillState === 'short' ? (
        <GameText tone="dark" style={styles.centered}>
          You have {groupThousands(coins)} coins.
        </GameText>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  centered: {
    textAlign: 'center',
  },
});
