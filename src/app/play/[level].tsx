import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LevelBoard } from '@/components/game/level-board';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { requestOutOfHeartsPanel } from '@/game-ui/out-of-hearts-request';
import { useMountValue } from '@/hooks/use-mount-value';
import { useCurrentLevel } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { isLevelUnlocked } from '@/player/progress';
import { getPlayerSnapshot } from '@/player/store';
import { MAX_LEVEL, parseLevelParam } from '@/utils/level';

/** Goes back to the Home tab, removing this screen from history instead of stacking a new Home. */
function goHome() {
  router.dismissTo('/');
}

/**
 * Opens the next level in place of this one, so history stays `[(tabs), play]` and back goes Home.
 * The last level goes Home instead.
 */
function continueAfter(level: number) {
  if (level >= MAX_LEVEL) {
    goHome();
    return;
  }
  router.replace({ pathname: '/play/[level]', params: { level: String(level + 1) } });
}

export default function PlayScreen() {
  const params = useLocalSearchParams<'/play/[level]'>();
  const currentLevel = useCurrentLevel();
  const level = parseLevelParam(params.level);
  // Decided once, when the screen mounts: losing a heart on this screen never sends the player away.
  const hasLifeOnEntry = useMountValue(() => hasLifeToPlay(getPlayerSnapshot(), Date.now()));

  if (level === null || !isLevelUnlocked(level, currentLevel)) {
    return <RedirectHome outOfHearts={false} />;
  }
  if (!hasLifeOnEntry) {
    return <RedirectHome outOfHearts />;
  }
  return <LevelScreen level={level} />;
}

/**
 * A level the player may not enter paints only the background, then returns Home. A malformed,
 * out-of-range or locked level does so silently; a valid one with no hearts left first asks Home
 * to open its OUT OF HEARTS panel. The Stack mounts only after the player document has loaded, so
 * a cold deep link is checked against the stored progress and hearts too.
 */
function RedirectHome({ outOfHearts }: { outOfHearts: boolean }) {
  useFocusEffect(
    useCallback(() => {
      if (outOfHearts) {
        requestOutOfHeartsPanel();
      }
      goHome();
    }, [outOfHearts]),
  );

  return <ScreenBackground />;
}

function LevelScreen({ level }: { level: number }) {
  const padding = useScreenPadding({ bottomInset: true });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <LevelBoard
          key={level}
          level={level}
          isSettingsOpen={isSettingsOpen}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onHome={goHome}
          onContinue={() => continueAfter(level)}
        />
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
});
