import { StyleSheet, View } from 'react-native';

import { CoinIcon } from '@/components/ui/coin-icon';
import { GamePanelFrame } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { type IconName, RoundIconButton } from '@/components/ui/round-icon-button';
import { Spacing } from '@/constants/theme';
import { stuckAddBottleOption, type StuckOption, stuckUndoOption } from '@/game-ui/level-outcome';
import { type GameSession } from '@/game-ui/use-game-session';
import { useActOnce } from '@/hooks/use-act-once';
import { useCoins } from '@/hooks/use-player';
import { groupThousands } from '@/utils/format';

type NoMovesPanelProps = {
  /** The helper counts the two options are worked out from. */
  session: Pick<GameSession, 'canUndo' | 'undosUsed' | 'canAddBottle' | 'bottlesAdded'>;
  onUndo: () => void;
  onAddBottle: () => void;
  /** Fails the level, which costs 1 heart. */
  onGiveUp: () => void;
  /** Back to the stuck board, where the helper bar (and the free Reset) works. */
  onClose: () => void;
};

const MESSAGE =
  'No more pours are possible. Undo a pour or add a bottle to keep going. Giving up costs 1 heart.';
const BADGE_COIN_SIZE = 16;

/**
 * NO MOVES LEFT: Undo and Add Bottle, with the helper bar's badges and prices against the live
 * balance (dimmed, and saying why, when unaffordable or used), and GIVE UP. It is the outcome
 * layer's content, so it never opens a second panel.
 */
export function NoMovesPanel({
  session,
  onUndo,
  onAddBottle,
  onGiveUp,
  onClose,
}: NoMovesPanelProps) {
  const coins = useCoins();
  const actOnce = useActOnce();
  const undo = stuckUndoOption({
    canUndo: session.canUndo,
    undosUsed: session.undosUsed,
    coins,
  });
  const addBottle = stuckAddBottleOption({
    canAddBottle: session.canAddBottle,
    bottlesAdded: session.bottlesAdded,
    coins,
  });

  return (
    <GamePanelFrame title="NO MOVES LEFT" onClose={onClose}>
      <GameText tone="dark" style={styles.centered}>
        {MESSAGE}
      </GameText>
      <View style={styles.options}>
        <OptionButton icon="undo-variant" caption="UNDO" option={undo} onPress={onUndo} />
        <OptionButton
          icon="bottle-tonic-plus"
          caption="ADD BOTTLE"
          option={addBottle}
          onPress={onAddBottle}
        />
      </View>
      <GameText tone="dark" style={styles.centered}>
        You have {groupThousands(coins)} coins.
      </GameText>
      <View style={styles.stretch}>
        <PillButton
          size="md"
          variant="red"
          icon="flag-variant"
          label="GIVE UP"
          accessibilityLabel="Give up, costs 1 heart"
          onPress={() => actOnce(onGiveUp)}
        />
      </View>
    </GamePanelFrame>
  );
}

type OptionButtonProps = {
  icon: IconName;
  /** Shown under the button; the button already says its name, so screen readers skip it. */
  caption: string;
  option: StuckOption;
  onPress: () => void;
};

function OptionButton({ icon, caption, option, onPress }: OptionButtonProps) {
  return (
    <View style={styles.option}>
      <RoundIconButton
        size="lg"
        variant="violet"
        icon={icon}
        accessibilityLabel={option.accessibilityLabel}
        badge={option.badge.text}
        badgeIcon={option.badge.isPrice ? <CoinIcon size={BADGE_COIN_SIZE} /> : undefined}
        disabled={option.disabled}
        onPress={onPress}
      />
      <GameText variant="label" tone="dark" numberOfLines={1} aria-hidden>
        {caption}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    textAlign: 'center',
  },
  options: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.five,
  },
  option: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  stretch: {
    alignSelf: 'stretch',
  },
});
