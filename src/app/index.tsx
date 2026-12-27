import { CoinPill, IconButton } from '@mukeshbuwade1/game-ui';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { type Dispatch, type SetStateAction, useCallback, useRef, useState } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { continueWithInterstitial, PLAY_AD_WAIT_MS } from '@/ads';
import { useScreenView } from '@/analytics';
import { DailyRewardPanel } from '@/components/daily-reward/daily-reward-panel';
import { HeartsPanel } from '@/components/hearts/hearts-panel';
import { DailyRewardButton } from '@/components/home/daily-reward-button';
import { HeartsPill } from '@/components/home/hearts-pill';
import { LevelCard } from '@/components/home/home-cards';
import { HomeHero } from '@/components/home/home-hero';
import { RewardFlyIn, type WindowPoint } from '@/components/home/reward-fly-in';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { useDailyRewardAutoOpen } from '@/game-ui/use-daily-reward-auto-open';
import { useCoins, useCurrentLevel } from '@/hooks/use-player';
import { PlayButton } from '@/kit/play-button';
import { VioletScreen } from '@/kit/violet-screen';
import { getPlayerSnapshot } from '@/player/store';

/**
 * Home's popups: Out of hearts and the daily reward. At most one is open, so a popup that opens by
 * itself does so only when none is, in one functional update.
 */
type HomePanel = 'outOfHearts' | 'daily' | null;

/**
 * A level the player had no hearts for asks for OUT OF HEARTS; it opens shortly after Home gains
 * focus, unless Home loses focus first or another panel is already open. Returns true while such a
 * request waits to open, so DAILY REWARD stays back and OUT OF HEARTS goes first.
 */
function useOutOfHeartsRequest(setPanel: Dispatch<SetStateAction<HomePanel>>): boolean {
  const [isOutOfHeartsPending, setIsOutOfHeartsPending] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!takeOutOfHeartsRequest()) {
        return undefined;
      }
      setIsOutOfHeartsPending(true);
      const timeout = setTimeout(() => {
        setIsOutOfHeartsPending(false);
        setPanel((current) => current ?? 'outOfHearts');
      }, HOME_PANEL_DELAY_MS);
      return () => {
        clearTimeout(timeout);
        setIsOutOfHeartsPending(false);
      };
    }, [setPanel]),
  );

  return isOutOfHeartsPending;
}

/**
 * The daily reward popup's close: the gift flies from the popup into the button under Settings,
 * which pulses as it lands. Under Reduce Motion only the pulse plays.
 */
function useDailyRewardLanding() {
  const reduceMotion = useReducedMotion();
  const buttonRef = useRef<ViewInstance>(null);
  const [flightTarget, setFlightTarget] = useState<WindowPoint | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  const land = useCallback(() => {
    setFlightTarget(null);
    setPulseKey((key) => key + 1);
  }, []);

  function flyIn() {
    const button = buttonRef.current;
    if (reduceMotion || button === null) {
      land();
      return;
    }
    button.measureInWindow((x, y, width, height) => {
      setFlightTarget({ x: x + width / 2, y: y + height / 2 });
    });
  }

  return { buttonRef, flightTarget, pulseKey, flyIn, land };
}

/**
 * Home, laid out like the kit's Home: Settings with the daily reward under it, hearts and coins
 * (whose + opens the Shop) on top, the game's name, the level with the next chest, and Play pinned
 * at the bottom, outside the scroll, so it shows above the banner even on a short phone. Me and
 * Remove ads are in Settings. Out of hearts and the daily reward open over it; the daily reward
 * opens by itself on the first launch of each day and closes into its button.
 */
export default function HomeScreen() {
  const router = useRouter();
  const isOpeningLevelRef = useRef(false);
  const [isWaitingForAd, setIsWaitingForAd] = useState(false);
  const currentLevel = useCurrentLevel();
  const coins = useCoins();
  const [panel, setPanel] = useState<HomePanel>(null);
  // Home stays mounted under the game, and its popups are native modals that would draw over it, so
  // they show only while Home is on screen. One chosen while Home was covered waits for its return.
  const isFocused = useIsFocused();
  useScreenView('home');
  const isOutOfHeartsPending = useOutOfHeartsRequest(setPanel);

  // DAILY REWARD opens by itself only into a free Home, in the same functional update as the check.
  const openDailyIfFree = useCallback(() => {
    setPanel((current) => current ?? 'daily');
  }, []);
  const { canClaim } = useDailyRewardAutoOpen({
    isPanelOpen: panel !== null,
    isOutOfHeartsPending,
    onAutoOpen: openDailyIfFree,
  });

  const { buttonRef, flightTarget, pulseKey, flyIn, land } = useDailyRewardLanding();

  function closePanel() {
    setPanel(null);
  }

  function closeDaily() {
    setPanel(null);
    flyIn();
  }

  /**
   * PLAY is a break too: an interstitial earned before the app was closed shows first. Right after
   * the app opens it may still be loading, so PLAY waits a moment for it, saying so.
   */
  function openLevel() {
    if (isOpeningLevelRef.current) {
      return;
    }
    isOpeningLevelRef.current = true;
    setIsWaitingForAd(true);
    continueWithInterstitial(() => {
      isOpeningLevelRef.current = false;
      setIsWaitingForAd(false);
      navigateToLevel();
    }, PLAY_AD_WAIT_MS);
  }

  function navigateToLevel() {
    router.navigate({
      pathname: '/play/[level]',
      params: { level: String(currentLevel) },
    });
  }

  /** Starting a level needs a heart (but does not spend one); without one, OUT OF HEARTS opens. */
  function play() {
    if (hasLifeToPlay(getPlayerSnapshot(), Date.now())) {
      openLevel();
    } else {
      setPanel('outOfHearts');
    }
  }

  function playAfterHearts() {
    closePanel();
    openLevel();
  }

  const isDailyVisible = isFocused ? panel === 'daily' : false;
  const isOutOfHeartsVisible = isFocused ? panel === 'outOfHearts' : false;

  return (
    <>
      <VioletScreen
        scroll
        footer={
          <PlayButton
            accessibilityHint={`Starts level ${currentLevel}`}
            isBusy={isWaitingForAd}
            onPress={play}
          />
        }>
        <View style={styles.bar}>
          <View style={styles.side}>
            <IconButton
              icon="settings"
              label="Settings"
              variant="surface"
              onPress={() => router.navigate('/settings')}
            />
            <DailyRewardButton
              ref={buttonRef}
              canClaim={canClaim}
              pulseKey={pulseKey}
              onPress={() => setPanel('daily')}
            />
          </View>
          <View style={styles.counters}>
            <HeartsPill />
            <CoinPill amount={coins} onAdd={() => router.navigate('/shop')} />
          </View>
        </View>

        <HomeHero />
        <LevelCard />
      </VioletScreen>

      <DailyRewardPanel visible={isDailyVisible} onClose={closeDaily} />
      <HeartsPanel
        visible={isOutOfHeartsVisible}
        onClose={closePanel}
        onContinue={playAfterHearts}
      />
      {flightTarget === null ? null : <RewardFlyIn target={flightTarget} onArrive={land} />}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  side: { gap: 12 },
  counters: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
