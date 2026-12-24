import { Button, Text } from '@mukeshbuwade1/game-ui';
import { AccessibilityInfo } from 'react-native';

import { logEvent } from '@/analytics';
import {
  REFILL_DONE_ANNOUNCEMENT,
  refillButtonLabel,
  type RefillState,
} from '@/game-ui/hearts-model';
import { buyLivesRefill } from '@/player/actions';
import { getRemoteSettings } from '@/remote-settings';
import { groupThousands } from '@/utils/format';

/**
 * The REFILL purchase every hearts panel runs: buys a full refill and, when it went through, logs
 * the coins spent and the refill, and announces it. Returns false when nothing was bought (short
 * of coins, or hearts already full).
 */
export function buyRefillAndAnnounce(): boolean {
  if (!buyLivesRefill()) {
    return false;
  }
  logEvent('coin_spend', { item: 'refill', amount: getRemoteSettings().refillLivesCostCoins });
  logEvent('hearts_refill');
  AccessibilityInfo.announceForAccessibility(REFILL_DONE_ANNOUNCEMENT);
  return true;
}

type RefillOfferProps = {
  refillState: RefillState;
  coins: number;
  onRefill: () => void;
};

/**
 * Refill with its price, "Refill for 150 coins". It is enabled only when the player can afford it;
 * when they are short, it is dimmed and their balance shows under it.
 */
export function RefillOffer({ refillState, coins, onRefill }: RefillOfferProps) {
  return (
    <>
      <Button
        label={refillButtonLabel()}
        icon="heart"
        accessibilityHint={refillState === 'short' ? 'Not enough coins' : undefined}
        disabled={refillState !== 'affordable'}
        onPress={onRefill}
      />
      {refillState === 'short' ? (
        <Text tone="muted" align="center">{`You have ${groupThousands(coins)} coins.`}</Text>
      ) : null}
    </>
  );
}
