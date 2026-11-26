import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { OutOfHeartsPanel } from '@/components/hearts/out-of-hearts-panel';
import { ComingSoonPanel } from '@/components/home/coming-soon-panel';
import { HomeTopBar } from '@/components/home/home-top-bar';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { type ComingSoonFeature } from '@/constants/coming-soon';
import { Layout, Spacing, Typography } from '@/constants/theme';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { useCurrentLevel } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { getPlayerSnapshot } from '@/player/store';

/** Largest width of the PLAY button on Home. */
const PLAY_MAX_WIDTH = 300;

/** Home's panels; at most one is open. */
type HomePanel = 'comingSoon' | 'settings' | 'hearts';

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const columnPadding = useScreenPadding({ bottomInset: false });
  const currentLevel = useCurrentLevel();
  // The last opened feature stays set while the panel fades out, so its text does not change.
  const [feature, setFeature] = useState<ComingSoonFeature>('profile');
  const [openPanel, setOpenPanel] = useState<HomePanel | null>(null);

  // A level the player had no hearts for asks for OUT OF HEARTS; it opens shortly after Home gains
  // focus, unless Home loses focus first or another panel is already open.
  useFocusEffect(
    useCallback(() => {
      if (!takeOutOfHeartsRequest()) {
        return undefined;
      }
      const timeout = setTimeout(() => {
        setOpenPanel((current) => current ?? 'hearts');
      }, HOME_PANEL_DELAY_MS);
      return () => clearTimeout(timeout);
    }, []),
  );

  const isWide = width >= Layout.wideBreakpoint;

  function openComingSoon(next: ComingSoonFeature) {
    setFeature(next);
    setOpenPanel('comingSoon');
  }

  function closePanel() {
    setOpenPanel(null);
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
      setOpenPanel('hearts');
    }
  }

  function playAfterHearts() {
    closePanel();
    openLevel();
  }

  return (
    <ScreenBackground>
      <View style={[styles.column, columnPadding]}>
        <HomeTopBar onOpen={openComingSoon} onSettings={() => setOpenPanel('settings')} />

        <View style={styles.offerRow}>
          <RoundIconButton
            size="lg"
            icon="advertisements-off"
            badge="NO ADS"
            accessibilityLabel="No ads"
            onPress={() => openComingSoon('noAds')}
          />
          <RoundIconButton
            size="lg"
            icon="piggy-bank"
            badge="PIGGY"
            accessibilityLabel="Piggy bank"
            onPress={() => openComingSoon('piggy')}
          />
        </View>

        <View style={styles.titleArea}>
          <View accessible accessibilityRole="header" accessibilityLabel="Water Sort Puzzle Game">
            <GameText variant="title" style={isWide ? styles.titleWide : styles.centered}>
              WATER SORT
            </GameText>
            <GameText variant="heading" style={styles.centered}>
              PUZZLE GAME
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

      <ComingSoonPanel
        feature={feature}
        visible={openPanel === 'comingSoon'}
        onClose={closePanel}
      />
      <SettingsPanel visible={openPanel === 'settings'} onClose={closePanel} />
      <OutOfHeartsPanel
        visible={openPanel === 'hearts'}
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
    justifyContent: 'space-between',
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
