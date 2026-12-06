import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CandyCard } from '@/components/shop/candy-card';
import { CoinIcon } from '@/components/ui/coin-icon';
import { FlameIcon } from '@/components/ui/flame-icon';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { Motion, Spacing } from '@/constants/theme';
import { useEntrance } from '@/game-ui/use-entrance';
import { RESULT_BUTTONS_DELAY_MS } from '@/game-ui/use-result-focus';
import {
  type StreakSaverButton,
  type StreakSaverState,
  type StreakSaverView,
  streakSaverView,
} from '@/game-ui/win-streak-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useCoins } from '@/hooks/use-player';

type StreakSaverRowProps = {
  saver: StreakSaverState;
  reduceMotion: boolean;
  /** KEEP STREAK; false when nothing was bought, which leaves the button ready again. */
  onKeep: () => boolean;
  /** GET COINS: the Shop over the level. */
  onGetCoins: () => void;
};

const PROMPT_FLAME_SIZE = 32;
const KEPT_FLAME_SIZE = 28;
const PRICE_COIN_SIZE = 22;
const PROMPT_MAX_LINES = 2;
/** STREAK KEPT! springs in from this scale. */
const KEPT_POP_FROM = 0.6;

/**
 * FAILED!'s streak saver, on a pink Shop card: while offered, the prompt with its price (one
 * element) and KEEP STREAK, or GET COINS when the live balance is short; once kept, STREAK KEPT!.
 * It fades in with the result buttons. The button acts at most once while the row is shown, and
 * again after a refused purchase.
 */
export function StreakSaverRow({ saver, reduceMotion, onKeep, onGetCoins }: StreakSaverRowProps) {
  const coins = useCoins();
  const actOnce = useActOnce();
  const view = streakSaverView({ ...saver, coins });
  const entrance = useEntrance({
    reduceMotion,
    delayMs: RESULT_BUTTONS_DELAY_MS,
    durationMs: Motion.panelFadeMs,
  });

  function press(button: StreakSaverButton) {
    actOnce(button.kind === 'keep' ? onKeep : onGetCoins);
  }

  return (
    <Animated.View style={[styles.slot, entrance]}>
      <CandyCard tone="pink" style={styles.card}>
        {view.button === null ? (
          <KeptLine view={view} reduceMotion={reduceMotion} />
        ) : (
          <>
            <SaverPrompt view={view} />
            <SaverButton button={view.button} onPress={press} />
          </>
        )}
      </CandyCard>
    </Animated.View>
  );
}

/** The flame, `KEEP YOUR 5 WIN STREAK?` and the price chip, read as one element. */
function SaverPrompt({ view }: { view: StreakSaverView }) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={view.promptLabel}
      style={styles.row}>
      <FlameIcon size={PROMPT_FLAME_SIZE} />
      <GameText variant="body" numberOfLines={PROMPT_MAX_LINES} style={styles.prompt}>
        {view.promptText}
      </GameText>
      <View style={styles.price}>
        <CoinIcon size={PRICE_COIN_SIZE} />
        <GameText variant="body" numberOfLines={1}>
          {view.priceText}
        </GameText>
      </View>
    </View>
  );
}

type SaverButtonProps = {
  button: StreakSaverButton;
  onPress: (button: StreakSaverButton) => void;
};

/** KEEP STREAK or GET COINS, across the card. */
function SaverButton({ button, onPress }: SaverButtonProps) {
  return (
    <PillButton
      size="md"
      fitLabel
      variant={button.variant}
      icon={button.icon}
      label={button.label}
      accessibilityLabel={button.accessibilityLabel}
      onPress={() => onPress(button)}
    />
  );
}

/** STREAK KEPT!, which springs in when the saver is bought (static under Reduce Motion). */
function KeptLine({ view, reduceMotion }: { view: StreakSaverView; reduceMotion: boolean }) {
  const entrance = useEntrance({ reduceMotion, popFrom: KEPT_POP_FROM });

  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={view.keptLabel}
      style={[styles.row, styles.kept, entrance]}>
      <FlameIcon size={KEPT_FLAME_SIZE} />
      <GameText variant="body" numberOfLines={1}>
        {view.keptText}
      </GameText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: {
    alignSelf: 'stretch',
  },
  card: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  prompt: {
    flex: 1,
  },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  kept: {
    justifyContent: 'center',
  },
});
