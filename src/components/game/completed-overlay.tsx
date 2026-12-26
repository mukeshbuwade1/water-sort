import {
  Button,
  Chip,
  Icon,
  Text,
  type Theme,
  useTheme,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type ViewInstance } from 'react-native';

import { useIsFullScreenAdShowing } from '@/ads';
import { CompletedChest } from '@/components/game/completed-chest';
import { CompletedReward } from '@/components/game/completed-reward';
import { ResultButtons, ResultCard } from '@/components/game/result-overlay-parts';
import { WinStars } from '@/components/game/win-stars';
import {
  ALL_LEVELS_TEXT,
  ALL_LEVELS_TITLE,
  helpersText,
  isLastLevel,
  levelCompleteTitle,
  movesText,
  nextLevelLabel,
  OPENING_AD_LABEL,
  REQUEST_LEVELS_LABEL,
  winPraiseText,
} from '@/game-ui/completed-model';
import { useDoubleCoinsOffer } from '@/game-ui/use-double-coins-offer';
import { useResultFocus } from '@/game-ui/use-result-focus';
import { type StreakBonus } from '@/game-ui/win-streak-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useOpenWebsite, WEBSITE_FAILED_TEXT } from '@/hooks/use-open-website';
import { NoteLine } from '@/kit/note-line';
import { SquareIconButton } from '@/kit/square-icon-button';
import { type StarRating } from '@/player/types';
import { type LevelChest } from '@/rewards/level-chest';

type CompletedOverlayProps = {
  level: number;
  stars: StarRating;
  coins: number;
  /** Pours in the winning attempt. */
  moves: number;
  /** Undos and added bottles in the winning attempt. */
  helperUses: number;
  /** The win streak bonus paid on top of `coins`, or null for none. */
  streakBonus: StreakBonus | null;
  /** The level chest paid on top of `coins`, or null for none. */
  chest: LevelChest | null;
  reduceMotion: boolean;
  /** Opens the next level, or goes Home after the last one. */
  onContinue: () => void;
  onHome: () => void;
  /** Called once focus is on the title, to announce the result. */
  onShown: () => void;
};

const CHIP_ICON_SIZE = 16;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    titles: { alignSelf: 'stretch', alignItems: 'center', gap: t.space.xs },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.space.sm },
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: t.space.md },
    next: { flex: 1 },
  });

/**
 * The level complete popup, in the house style Word Search shares: a dark card whatever the phone's
 * setting, three stars over gold rays, "Level 7 complete!" and what the stars mean, chips for the
 * moves and helpers, the coin reward (with the win streak line, and the level chest under it when
 * the win paid one), then Home beside Next level. The reward, any bonus and any chest are already
 * paid when it shows; a replay pays none, so it shows no reward. While a rewarded ad is loaded, a
 * button over the row offers to double the level reward, and once its ad pays the reward shows the
 * new total. Focus moves to the title once the card is in, and its buttons act at most once.
 * Between a Next level press and the interstitial that may follow it opening, Next level shows that
 * an ad is loading. Render it inside `DarkKitTheme`.
 */
export function CompletedOverlay({
  level,
  stars,
  coins,
  moves,
  helperUses,
  streakBonus,
  chest,
  reduceMotion,
  onContinue,
  onHome,
  onShown,
}: CompletedOverlayProps) {
  const styles = useThemedStyles(makeStyles);
  const titleRef = useRef<ViewInstance>(null);
  const actOnce = useActOnce();
  const [hasContinued, setHasContinued] = useState(false);
  const isAdShowing = useIsFullScreenAdShowing();
  const isAdOpening = hasContinued && isAdShowing;
  const { shownCoins, offer } = useDoubleCoinsOffer(coins);
  const { open: openWebsite, hasFailed: websiteFailed } = useOpenWebsite('game');
  useResultFocus(titleRef, reduceMotion, onShown);
  const isLast = isLastLevel(level);
  const title = isLast ? ALL_LEVELS_TITLE : levelCompleteTitle(level);

  return (
    <ResultCard reduceMotion={reduceMotion}>
      <WinStars stars={stars} reduceMotion={reduceMotion} />
      <View style={styles.titles}>
        <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={title}>
          <Text variant="display" align="center">
            {title}
          </Text>
        </View>
        <Text tone="muted" align="center">
          {isLast ? ALL_LEVELS_TEXT : winPraiseText(stars)}
        </Text>
      </View>
      <View style={styles.chips}>
        <Chip
          label={movesText(moves)}
          leading={<Icon name="check" size={CHIP_ICON_SIZE} color="success" />}
        />
        <Chip
          label={helpersText(helperUses)}
          leading={<Icon name="hint" size={CHIP_ICON_SIZE} color="accentText" />}
        />
      </View>
      <CompletedReward
        coins={shownCoins}
        streakBonus={streakBonus}
        chest={chest}
        reduceMotion={reduceMotion}
      />
      {chest === null ? null : (
        <CompletedChest
          chest={chest}
          hasStreakBonus={streakBonus !== null}
          reduceMotion={reduceMotion}
        />
      )}
      <ResultButtons reduceMotion={reduceMotion}>
        {isLast ? (
          <Button
            variant="secondary"
            icon="mail"
            label={REQUEST_LEVELS_LABEL}
            onPress={() => openWebsite('feedback')}
          />
        ) : null}
        {websiteFailed ? <NoteLine text={WEBSITE_FAILED_TEXT} announce /> : null}
        {offer === null ? null : (
          <Button
            variant="secondary"
            icon="video"
            label={offer.label}
            accessibilityHint={offer.accessibilityLabel}
            disabled={offer.disabled}
            onPress={offer.onPress}
          />
        )}
        <View style={styles.row}>
          <SquareIconButton icon="home" label="Home" onPress={() => actOnce(onHome)} />
          <View style={styles.next}>
            <NextLevelButton
              level={level}
              isAdOpening={isAdOpening}
              onPress={() =>
                actOnce(() => {
                  setHasContinued(true);
                  onContinue();
                })
              }
            />
          </View>
        </View>
      </ResultButtons>
    </ResultCard>
  );
}

type NextLevelButtonProps = {
  level: number;
  /** The interstitial after this level is on its way: the button shows it loading, and does nothing. */
  isAdOpening: boolean;
  onPress: () => void;
};

/** Next level, or, while the interstitial after the level opens, a spinner and "Loading ad". */
function NextLevelButton({ level, isAdOpening, onPress }: NextLevelButtonProps) {
  const theme = useTheme();
  if (isAdOpening) {
    return (
      <Button
        label={OPENING_AD_LABEL}
        leading={<ActivityIndicator size="small" color={theme.colors.onAccent} />}
        feedback={null}
        onPress={() => undefined}
      />
    );
  }
  return <Button label={nextLevelLabel(level)} icon="play" feedback="start" onPress={onPress} />;
}
