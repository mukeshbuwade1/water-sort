import { useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ComingSoonPanel } from '@/components/home/coming-soon-panel';
import { HomeTopBar } from '@/components/home/home-top-bar';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { type ComingSoonFeature } from '@/constants/coming-soon';
import { DEMO_PLAYER } from '@/constants/demo';
import { Layout, Spacing, Typography } from '@/constants/theme';

/** Largest width of the PLAY button on Home. */
const PLAY_MAX_WIDTH = 300;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // The last opened feature stays set while the panel fades out, so its text does not change.
  const [feature, setFeature] = useState<ComingSoonFeature>('play');
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const gutter = width < Layout.compactBreakpoint ? Layout.gutterCompact : Layout.gutter;
  const isWide = width >= Layout.wideBreakpoint;
  // iOS NativeTabs reports the tab bar in insets.bottom; Android and web already sit above it.
  const bottomInset = Platform.OS === 'ios' ? insets.bottom : 0;
  const columnPadding = {
    paddingTop: insets.top + Spacing.two,
    paddingLeft: insets.left + gutter,
    paddingRight: insets.right + gutter,
    paddingBottom: bottomInset + Spacing.three,
  };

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
        <HomeTopBar
          coins={DEMO_PLAYER.coins}
          lives={DEMO_PLAYER.lives}
          nextLifeInSeconds={DEMO_PLAYER.nextLifeInSeconds}
          onOpen={openPanel}
        />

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
            accessibilityLabel="Play"
            onPress={() => openPanel('play')}
          />
        </View>
      </View>

      <ComingSoonPanel feature={feature} visible={isPanelOpen} onClose={closePanel} />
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
