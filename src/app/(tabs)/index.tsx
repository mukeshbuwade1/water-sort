import { Button, CoinPill, IconButton, ListRow, ListSection, Screen } from '@mukeshbuwade1/game-ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { type Dispatch, type SetStateAction, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ADS_ENABLED } from '@/ads';
import { useScreenView } from '@/analytics';
import { DailyRewardPanel } from '@/components/daily-reward/daily-reward-panel';
import { type HeartsMode, HeartsPanel } from '@/components/hearts/hearts-panel';
import { HeartsPill } from '@/components/home/hearts-pill';
import { DailyRewardCard, LevelCard } from '@/components/home/home-cards';
import { HomeHero } from '@/components/home/home-hero';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { useDailyRewardAutoOpen } from '@/game-ui/use-daily-reward-auto-open';
import { useCoins, useCurrentLevel, useNoAds } from '@/hooks/use-player';
import { useKitStatusBar } from '@/kit/use-kit-status-bar';
import { getPlayerSnapshot } from '@/player/store';

/** Home's panels; at most one is open. Profile and Settings are screens of their own. */
type HomePanel = 'hearts' | 'daily';

/**
 * The open panel, and the hearts panel's mode. They share one value so the out-of-hearts request
 * can open the panel only when none is open, in one functional update. The mode is chosen when the
 * hearts panel opens and kept while it fades out, so its title and body do not change.
 */
type HomePanels = { open: HomePanel | null; heartsMode: HeartsMode };

const NO_PANEL: HomePanels = { open: null, heartsMode: 'outOfHearts' };
const OUT_OF_HEARTS: HomePanels = { open: 'hearts', heartsMode: 'outOfHearts' };

/**
 * A level the player had no hearts for asks for OUT OF HEARTS; it opens shortly after Home gains
 * focus, unless Home loses focus first or another panel is already open. Returns true while such a
 * request waits to open, so DAILY REWARD stays back and OUT OF HEARTS goes first.
 */
function useOutOfHeartsRequest(setPanels: Dispatch<SetStateAction<HomePanels>>): boolean {
  const [isOutOfHeartsPending, setIsOutOfHeartsPending] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!takeOutOfHeartsRequest()) {
        return undefined;
      }
      setIsOutOfHeartsPending(true);
      const timeout = setTimeout(() => {
        setIsOutOfHeartsPending(false);
        setPanels((current) => (current.open === null ? OUT_OF_HEARTS : current));
      }, HOME_PANEL_DELAY_MS);
      return () => {
        clearTimeout(timeout);
        setIsOutOfHeartsPending(false);
      };
    }, [setPanels]),
  );

  return isOutOfHeartsPending;
}

/**
 * Home, laid out like the kit's Home: Settings, hearts and coins on top, the game's name, the daily
 * reward, the No Ads offer, the level with the next chest, and Play at the bottom. HEARTS and DAILY
 * REWARD open over it.
 */
export default function HomeScreen() {
  const router = useRouter();
  const currentLevel = useCurrentLevel();
  const coins = useCoins();
  const noAds = useNoAds();
  // The NO ADS offer leads to the Shop; without ads, or once No Ads is owned, it is hidden.
  const showNoAds = ADS_ENABLED && !noAds;
  const [panels, setPanels] = useState<HomePanels>(NO_PANEL);
  useScreenView('home');
  useKitStatusBar();
  const isOutOfHeartsPending = useOutOfHeartsRequest(setPanels);

  // DAILY REWARD opens by itself only into a free Home, in the same functional update as the check.
  const openDailyIfFree = useCallback(() => {
    setPanels((current) => (current.open === null ? { ...current, open: 'daily' } : current));
  }, []);
  useDailyRewardAutoOpen({
    isPanelOpen: panels.open !== null,
    isOutOfHeartsPending,
    onAutoOpen: openDailyIfFree,
  });

  function openPanel(open: HomePanel) {
    setPanels((current) => ({ ...current, open }));
  }

  function closePanel() {
    setPanels((current) => ({ ...current, open: null }));
  }

  /** The hearts pill: HEARTS with at least one heart, otherwise OUT OF HEARTS. */
  function openHearts() {
    const heartsMode = hasLifeToPlay(getPlayerSnapshot(), Date.now()) ? 'status' : 'outOfHearts';
    setPanels({ open: 'hearts', heartsMode });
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
      setPanels(OUT_OF_HEARTS);
    }
  }

  function playAfterHearts() {
    closePanel();
    openLevel();
  }

  return (
    <>
      <Screen scroll inTabs>
        <View style={styles.bar}>
          <IconButton
            icon="settings"
            label="Settings"
            variant="surface"
            onPress={() => router.navigate('/settings')}
          />
          <View style={styles.counters}>
            <HeartsPill onPress={openHearts} />
            <CoinPill amount={coins} onAdd={() => router.navigate('/shop')} />
          </View>
        </View>

        <HomeHero />
        <DailyRewardCard onOpen={() => openPanel('daily')} />
        {showNoAds ? (
          <ListSection>
            <ListRow icon="noAds" label="Remove ads" onPress={() => router.navigate('/shop')} />
          </ListSection>
        ) : null}
        <LevelCard />

        <View style={styles.spacer} />
        <Button label="Play" accessibilityHint={`Starts level ${currentLevel}`} onPress={play} />
      </Screen>

      <DailyRewardPanel visible={panels.open === 'daily'} onClose={closePanel} />
      <HeartsPanel
        visible={panels.open === 'hearts'}
        mode={panels.heartsMode}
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
