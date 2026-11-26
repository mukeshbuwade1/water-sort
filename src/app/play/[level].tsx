import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LevelBoard } from '@/components/game/level-board';
import { TierBadge } from '@/components/game/tier-badge';
import { PlayTopBar } from '@/components/play/play-top-bar';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { getLevelConfig } from '@/game';
import { useCurrentLevel } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { isLevelUnlocked } from '@/player/progress';
import { parseLevelParam } from '@/utils/level';

/** Goes back to the Home tab, removing this screen from history instead of stacking a new Home. */
function goHome() {
  router.dismissTo('/');
}

export default function PlayScreen() {
  const params = useLocalSearchParams<'/play/[level]'>();
  const currentLevel = useCurrentLevel();
  const level = parseLevelParam(params.level);

  if (level === null || !isLevelUnlocked(level, currentLevel)) {
    return <RedirectHome />;
  }
  return <LevelScreen level={level} />;
}

/**
 * A malformed, out-of-range or locked level paints only the background, then silently returns
 * Home. The Stack mounts only after the player document has loaded, so a cold deep link is checked
 * against the stored progress too.
 */
function RedirectHome() {
  useFocusEffect(
    useCallback(() => {
      goHome();
    }, []),
  );

  return <ScreenBackground />;
}

function LevelScreen({ level }: { level: number }) {
  const padding = useScreenPadding({ bottomInset: true });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { tier, isBonus } = getLevelConfig(level);

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <View style={styles.header}>
          <PlayTopBar level={level} onHome={goHome} onSettings={() => setIsSettingsOpen(true)} />
          <TierBadge tier={tier} isBonus={isBonus} />
        </View>
        <LevelBoard key={level} level={level} />
      </View>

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
  header: {
    gap: Spacing.two,
  },
});
