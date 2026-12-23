import { Button, type IconName, Text } from '@mukeshbuwade1/game-ui';

import { useRewardedStatus } from '@/ads';
import { isAddBottleViaAd, isUndoViaAd } from '@/game-ui/helper-bar-model';
import { stuckAddBottleOption, type StuckOption, stuckUndoOption } from '@/game-ui/level-outcome';
import { type GameSession } from '@/game-ui/use-game-session';
import { useActOnce } from '@/hooks/use-act-once';
import { useCoins } from '@/hooks/use-player';
import { KitPanel } from '@/kit/kit-popup';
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

/**
 * No moves left, in the kit's popup card: Undo and Add bottle, each saying what it costs against
 * the live balance (each says Watch ad while a rewarded ad pays for it; disabled, and saying
 * why to screen readers, when unaffordable or used), the
 * balance, and Give up. It is the outcome layer's content, so it never opens a second popup.
 */
export function NoMovesPanel({
  session,
  onUndo,
  onAddBottle,
  onGiveUp,
  onClose,
}: NoMovesPanelProps) {
  const coins = useCoins();
  const rewarded = useRewardedStatus();
  const actOnce = useActOnce();
  const undo = stuckUndoOption({
    canUndo: session.canUndo,
    undosUsed: session.undosUsed,
    coins,
    viaAd: isUndoViaAd({ undosUsed: session.undosUsed, coins, rewarded }),
  });
  const addBottle = stuckAddBottleOption({
    canAddBottle: session.canAddBottle,
    bottlesAdded: session.bottlesAdded,
    coins,
    viaAd: isAddBottleViaAd(rewarded),
  });

  return (
    <KitPanel title="No moves left" onClose={onClose}>
      <Text align="center">{MESSAGE}</Text>
      <OptionButton icon="undo" name="Undo" option={undo} onPress={onUndo} />
      <OptionButton icon="plus" name="Add bottle" option={addBottle} onPress={onAddBottle} />
      <Text variant="label" tone="muted" align="center">
        {`You have ${groupThousands(coins)} coins.`}
      </Text>
      <Button
        variant="ghost"
        icon="flag"
        label="Give up"
        accessibilityHint="Costs 1 heart"
        onPress={() => actOnce(onGiveUp)}
      />
    </KitPanel>
  );
}

type OptionButtonProps = {
  icon: IconName;
  name: string;
  option: StuckOption;
  onPress: () => void;
};

/** "Undo · 3 free", "Undo · 10 coins", "Add bottle · used": the helper and what it costs now. */
function optionLabel(name: string, option: StuckOption): string {
  const { text, isPrice } = option.badge;
  return `${name} · ${isPrice ? `${text} coins` : text.toLowerCase()}`;
}

function OptionButton({ icon, name, option, onPress }: OptionButtonProps) {
  return (
    <Button
      variant="secondary"
      icon={icon}
      label={optionLabel(name, option)}
      accessibilityHint={option.accessibilityLabel}
      disabled={option.disabled}
      onPress={onPress}
    />
  );
}
