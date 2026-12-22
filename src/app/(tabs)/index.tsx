import { CoinPill, IconButton, ListRow, ListSection } from '@mukeshbuwade1/game-ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { type Dispatch, type SetStateAction, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ADS_ENABLED } from '@/ads';
import { useScreenView } from '@/analytics';
import { DailyRewardPanel } from '@/components/daily-reward/daily-reward-panel';
import { HeartsPanel } from '@/components/hearts/hearts-panel';
import { HeartsPill } from '@/components/home/hearts-pill';
import { DailyRewardCard, LevelCard } from '@/components/home/home-cards';
import { HomeHero } from '@/components/home/home-hero';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { useDailyRewardAutoOpen } from '@/game-ui/use-daily-reward-auto-open';
import { useCoins, useCurrentLevel, useNoAds } from '@/hooks/use-player';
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
 * Home, laid out like the kit's Home: Settings, hearts and coins on top, the game's name, the daily
 * reward, the No Ads offer, the level with the next chest, and Play at the bottom. Out of hearts and
 * the daily reward open over it.
 */
export default function HomeScreen() {
  const router = useRouter();
  const currentLevel = useCurrentLevel();
  const coins = useCoins();
  const noAds = useNoAds();
  // The NO ADS offer leads to the Shop; without ads, or once No Ads is owned, it is hidden.
  const showNoAds = ADS_ENABLED && !noAds;
  const [panel, setPanel] = useState<HomePanel>(null);
  useScreenView('home');
  const isOutOfHeartsPending = useOutOfHeartsRequest(setPanel);

  // DAILY REWARD opens by itself only into a free Home, in the same functional update as the check.
  const openDailyIfFree = useCallback(() => {
    setPanel((current) => current ?? 'daily');
  }, []);
  useDailyRewardAutoOpen({
    isPanelOpen: panel !== null,
    isOutOfHeartsPending,
    onAutoOpen: openDailyIfFree,
  });

  function closePanel() {
    setPanel(null);
  }

  function openLevel() {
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

  return (
    <>
      <VioletScreen scroll inTabs>
        <View style={styles.bar}>
          <IconButton
            icon="settings"
            label="Settings"
            variant="surface"
            onPress={() => router.navigate('/settings')}
          />
          <View style={styles.counters}>
            <HeartsPill />
            <CoinPill amount={coins} onAdd={() => router.navigate('/shop')} />
          </View>
        </View>

        <HomeHero />
        <DailyRewardCard onOpen={() => setPanel('daily')} />
        {showNoAds ? (
          <ListSection>
            <ListRow icon="noAds" label="Remove ads" onPress={() => router.navigate('/shop')} />
          </ListSection>
        ) : null}
        <LevelCard />

        <View style={styles.spacer} />
        <PlayButton accessibilityHint={`Starts level ${currentLevel}`} onPress={play} />
      </VioletScreen>

      <DailyRewardPanel visible={panel === 'daily'} onClose={closePanel} />
      <HeartsPanel
        visible={panel === 'outOfHearts'}
        onClose={closePanel}
        onContinue={playAfterHearts}
      />
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  counters: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spacer: { flexGrow: 1 },
});
