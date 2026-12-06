import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { type Dispatch, type SetStateAction, useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ADS_ENABLED } from '@/ads';
import { useScreenView } from '@/analytics';
import { AccountConfirmPanel } from '@/components/account/account-confirm-panel';
import { DailyRewardPanel } from '@/components/daily-reward/daily-reward-panel';
import { type HeartsMode, HeartsPanel } from '@/components/hearts/hearts-panel';
import { HomeOfferRow } from '@/components/home/home-offer-row';
import { HomeTopBar } from '@/components/home/home-top-bar';
import { NextChestHint } from '@/components/home/next-chest-hint';
import { PlayCta } from '@/components/home/play-cta';
import { ProfilePanel } from '@/components/profile/profile-panel';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { useDailyRewardAutoOpen } from '@/game-ui/use-daily-reward-auto-open';
import { useCurrentLevel, useNoAds } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { getPlayerSnapshot } from '@/player/store';

/** Largest width of the PLAY button on Home. */
const PLAY_MAX_WIDTH = 300;
/** The title art, rendered from assets/brand/home-logo.mjs by scripts/render-brand.mjs. */
const HOME_LOGO = require('@/assets/images/home-logo.png');

const LOGO_MAX_WIDTH = 440;

/** Home's panels; at most one is open. SIGN OUT and DELETE ACCOUNT open from Profile. */
type HomePanel = 'settings' | 'hearts' | 'profile' | 'signOut' | 'deleteAccount' | 'daily';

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

export default function HomeScreen() {
  const router = useRouter();
  const columnPadding = useScreenPadding({ bottomInset: false });
  const currentLevel = useCurrentLevel();
  const noAds = useNoAds();
  // The NO ADS offer leads to the Shop; without ads, or once No Ads is owned, it is hidden.
  const showNoAds = ADS_ENABLED && !noAds;
  const [panels, setPanels] = useState<HomePanels>(NO_PANEL);
  useScreenView('home');
  const isOutOfHeartsPending = useOutOfHeartsRequest(setPanels);

  // DAILY REWARD opens by itself only into a free Home, in the same functional update as the check.
  const openDailyIfFree = useCallback(() => {
    setPanels((current) => (current.open === null ? { ...current, open: 'daily' } : current));
  }, []);
  const { canClaim: canClaimDaily } = useDailyRewardAutoOpen({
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
    <ScreenBackground>
      <View style={[styles.column, columnPadding]}>
        <HomeTopBar
          onProfile={() => openPanel('profile')}
          onShop={() => router.navigate('/shop')}
          onHearts={openHearts}
          onSettings={() => openPanel('settings')}
        />

        <HomeOfferRow
          canClaimDaily={canClaimDaily}
          onDaily={() => openPanel('daily')}
          showNoAds={showNoAds}
          onNoAds={() => router.navigate('/shop')}
        />

        <View style={styles.titleArea}>
          <Image
            source={HOME_LOGO}
            contentFit="contain"
            accessible
            accessibilityRole="header"
            accessibilityLabel="Water Sort: Liquid Color"
            style={styles.logo}
          />
        </View>

        <View style={styles.playSlot}>
          <PlayCta label="PLAY" accessibilityLabel={`Play level ${currentLevel}`} onPress={play} />
        </View>

        <NextChestHint maxWidth={PLAY_MAX_WIDTH} />
      </View>

      <ProfilePanel
        visible={panels.open === 'profile'}
        onClose={closePanel}
        onSignOut={() => openPanel('signOut')}
        onDeleteAccount={() => openPanel('deleteAccount')}
      />
      <AccountConfirmPanel
        visible={panels.open === 'signOut'}
        mode="signOut"
        onCancel={() => openPanel('profile')}
        onDone={closePanel}
      />
      <AccountConfirmPanel
        visible={panels.open === 'deleteAccount'}
        mode="delete"
        onCancel={() => openPanel('profile')}
        onDone={closePanel}
      />
      <SettingsPanel visible={panels.open === 'settings'} onClose={closePanel} />
      <DailyRewardPanel visible={panels.open === 'daily'} onClose={closePanel} />
      <HeartsPanel
        visible={panels.open === 'hearts'}
        mode={panels.heartsMode}
        onClose={closePanel}
        onContinue={playAfterHearts}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  titleArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: '100%',
    height: '100%',
    maxWidth: LOGO_MAX_WIDTH,
  },
  playSlot: {
    width: '100%',
    maxWidth: PLAY_MAX_WIDTH,
    alignSelf: 'center',
  },
});
