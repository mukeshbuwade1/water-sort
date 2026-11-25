import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ComingSoonPanel } from '@/components/home/coming-soon-panel';
import { PlayTopBar } from '@/components/play/play-top-bar';
import { EmptyStateCard } from '@/components/ui/empty-state-card';
import { ScreenBackground } from '@/components/ui/screen-background';
import { DEMO_PLAYER } from '@/constants/demo';
import { Layout, Spacing } from '@/constants/theme';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { parseLevelParam } from '@/utils/level';

/** Goes back to the Home tab, removing this screen from history instead of stacking a new Home. */
function goHome() {
  router.dismissTo('/');
}

export default function PlayScreen() {
  const params = useLocalSearchParams<'/play/[level]'>();
  const level = parseLevelParam(params.level);

  if (level === null) {
    return <InvalidLevelRedirect />;
  }
  return <LevelScreen level={level} />;
}

/** A malformed or out-of-range level paints only the background, then silently returns Home. */
function InvalidLevelRedirect() {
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

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <PlayTopBar
          level={level}
          coins={DEMO_PLAYER.coins}
          onHome={goHome}
          onSettings={() => setIsSettingsOpen(true)}
        />
        <View style={styles.body}>
          <EmptyStateCard
            icon="test-tube"
            title="COMING SOON"
            message="The puzzle board arrives in a later update."
          />
        </View>
      </View>

      <ComingSoonPanel
        feature="settings"
        visible={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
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
  body: {
    flex: 1,
    justifyContent: 'center',
  },
});
