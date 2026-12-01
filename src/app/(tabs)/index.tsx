import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useScreenView } from '@/analytics';
import { AccountConfirmPanel } from '@/components/account/account-confirm-panel';
import { type HeartsMode, HeartsPanel } from '@/components/hearts/hearts-panel';
import { HomeTopBar } from '@/components/home/home-top-bar';
import { ProfilePanel } from '@/components/profile/profile-panel';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing, Typography } from '@/constants/theme';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { useCurrentLevel, useNoAds } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { getPlayerSnapshot } from '@/player/store';

/** Largest width of the PLAY button on Home. */
const PLAY_MAX_WIDTH = 300;

/** Home's panels; at most one is open. SIGN OUT and DELETE ACCOUNT open from Profile. */
type HomePanel = 'settings' | 'hearts' | 'profile' | 'signOut' | 'deleteAccount';

/**
 * The open panel, and the hearts panel's mode. They share one value so the out-of-hearts request
 * can open the panel only when none is open, in one functional update. The mode is chosen when the
 * hearts panel opens and kept while it fades out, so its title and body do not change.
 */
type HomePanels = { open: HomePanel | null; heartsMode: HeartsMode };

const NO_PANEL: HomePanels = { open: null, heartsMode: 'outOfHearts' };
const OUT_OF_HEARTS: HomePanels = { open: 'hearts', heartsMode: 'outOfHearts' };

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const columnPadding = useScreenPadding({ bottomInset: false });
  const currentLevel = useCurrentLevel();
  const noAds = useNoAds();
  const [panels, setPanels] = useState<HomePanels>(NO_PANEL);
  useScreenView('home');

  // A level the player had no hearts for asks for OUT OF HEARTS; it opens shortly after Home gains
  // focus, unless Home loses focus first or another panel is already open.
  useFocusEffect(
    useCallback(() => {
      if (!takeOutOfHeartsRequest()) {
        return undefined;
      }
      const timeout = setTimeout(() => {
        setPanels((current) => (current.open === null ? OUT_OF_HEARTS : current));
      }, HOME_PANEL_DELAY_MS);
      return () => clearTimeout(timeout);
    }, []),
  );

  const isWide = width >= Layout.wideBreakpoint;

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

        {/* The NO ADS offer leads to the Shop; once No Ads is owned there is nothing to offer. */}
        {noAds ? null : (
          <View style={styles.offerRow}>
            <RoundIconButton
              size="lg"
              icon="advertisements-off"
              badge="NO ADS"
              accessibilityLabel="No ads"
              onPress={() => router.navigate('/shop')}
            />
          </View>
        )}

        <View style={styles.titleArea}>
          <View accessible accessibilityRole="header" accessibilityLabel="Water Sort: Liquid Color">
            <GameText variant="title" style={isWide ? styles.titleWide : styles.centered}>
              WATER SORT
            </GameText>
            <GameText variant="heading" style={styles.centered}>
              LIQUID COLOR
            </GameText>
          </View>
        </View>

        <View style={styles.playSlot}>
          <PillButton
            size="lg"
            icon="play"
            label="PLAY"
            accessibilityLabel={`Play level ${currentLevel}`}
            onPress={play}
          />
        </View>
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
  offerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  titleArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  titleWide: {
    ...Typography.titleWide,
    textAlign: 'center',
  },
  playSlot: {
    width: '100%',
    maxWidth: PLAY_MAX_WIDTH,
    alignSelf: 'center',
  },
});
