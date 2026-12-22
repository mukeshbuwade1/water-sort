import {
  Button,
  Card,
  Coin,
  Icon,
  Text,
  type Theme,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/theme';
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
  /** Keep streak; false when nothing was bought, which leaves the button ready again. */
  onKeep: () => boolean;
  /** Get coins: the Shop over the level. */
  onGetCoins: () => void;
};

const FLAME_SIZE = 24;
const PRICE_COIN_SIZE = 16;
/** Streak kept! springs in from this scale. */
const KEPT_POP_FROM = 0.6;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    slot: { alignSelf: 'stretch' },
    row: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
    prompt: { flex: 1 },
    price: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs },
    kept: { justifyContent: 'center' },
  });

/**
 * The level failed popup's streak saver, on a tinted card: while offered, the prompt with its price
 * (one element) and Keep streak, or Get coins when the live balance is short; once kept, Streak
 * kept!. It fades in with the result buttons. The button acts at most once while the row is shown,
 * and again after a refused purchase.
 */
export function StreakSaverRow({ saver, reduceMotion, onKeep, onGetCoins }: StreakSaverRowProps) {
  const styles = useThemedStyles(makeStyles);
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
      <Card variant="soft">
        {view.button === null ? (
          <KeptLine view={view} reduceMotion={reduceMotion} />
        ) : (
          <>
            <SaverPrompt view={view} />
            <Button
              variant={view.button.variant}
              icon={view.button.icon}
              label={view.button.label}
              accessibilityHint={view.button.accessibilityLabel}
              onPress={() => {
                if (view.button !== null) {
                  press(view.button);
                }
              }}
            />
          </>
        )}
      </Card>
    </Animated.View>
  );
}

/** The flame, "Keep your 5 win streak?" and the price, read as one element. */
function SaverPrompt({ view }: { view: StreakSaverView }) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={view.promptLabel}
      style={styles.row}>
      <Icon name="flame" size={FLAME_SIZE} color="gold" filled />
      <Text variant="headline" style={styles.prompt}>
        {view.promptText}
      </Text>
      <View style={styles.price}>
        <Coin size={PRICE_COIN_SIZE} />
        <Text variant="label" numberOfLines={1}>
          {view.priceText}
        </Text>
      </View>
    </View>
  );
}

/** Streak kept!, which springs in when the saver is bought (static under Reduce Motion). */
function KeptLine({ view, reduceMotion }: { view: StreakSaverView; reduceMotion: boolean }) {
  const styles = useThemedStyles(makeStyles);
  const entrance = useEntrance({ reduceMotion, popFrom: KEPT_POP_FROM });

  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={view.keptLabel}
      style={[styles.row, styles.kept, entrance]}>
      <Icon name="flame" size={FLAME_SIZE} color="gold" filled />
      <Text variant="headline" tone="success" numberOfLines={1}>
        {view.keptText}
      </Text>
    </Animated.View>
  );
}
