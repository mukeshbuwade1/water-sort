import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ComingSoonPanel } from '@/components/home/coming-soon-panel';
import { HomeTopBar } from '@/components/home/home-top-bar';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { type ComingSoonFeature } from '@/constants/coming-soon';
import { Layout, Spacing, Typography } from '@/constants/theme';
import { useCurrentLevel } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';

/** Largest width of the PLAY button on Home. */
const PLAY_MAX_WIDTH = 300;

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const columnPadding = useScreenPadding({ bottomInset: false });
  const currentLevel = useCurrentLevel();
  // The last opened feature stays set while the panel fades out, so its text does not change.
  const [feature, setFeature] = useState<ComingSoonFeature>('profile');
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const isWide = width >= Layout.wideBreakpoint;

  function openPanel(next: ComingSoonFeature) {
    setFeature(next);
    setIsPanelOpen(true);
  }

  function closePanel() {
    setIsPanelOpen(false);
  }

  return (
    <ScreenBackground>
      <View style={[styles.column, columnPadding]}>
        <HomeTopBar onOpen={openPanel} onSettings={() => setIsSettingsOpen(true)} />

        <View style={styles.offerRow}>
          <RoundIconButton
            size="lg"
            icon="advertisements-off"
            badge="NO ADS"
            accessibilityLabel="No ads"
            onPress={() => openPanel('noAds')}
          />
          <RoundIconButton
            size="lg"
            icon="piggy-bank"
            badge="PIGGY"
            accessibilityLabel="Piggy bank"
            onPress={() => openPanel('piggy')}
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
            onPress={() =>
              router.navigate({
                pathname: '/play/[level]',
                params: { level: String(currentLevel) },
              })
            }
          />
        </View>
      </View>

      <ComingSoonPanel feature={feature} visible={isPanelOpen} onClose={closePanel} />
      <SettingsPanel visible={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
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
