import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useScreenView } from '@/analytics';
import { LeaderboardListRow } from '@/components/leaderboard/leaderboard-list-row';
import { LeaderboardPodium } from '@/components/leaderboard/leaderboard-podium';
import { YourRankBar } from '@/components/leaderboard/your-rank-bar';
import { GameText } from '@/components/ui/game-text';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { LEADERBOARD_TITLE } from '@/game-ui/leaderboard-model';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { useLeaderboard } from '@/leaderboard/use-leaderboard';

const PODIUM_SIZE = 3;
const TITLE_MIN_FONT_SCALE = 0.6;

/**
 * The Leaderboard screen: the title, then the podium and the other ranks in a scroll view, then the
 * player's YOUR RANK bar pinned above the tab bar. A new board remounts the scroll view, so every
 * visit starts at the top. The tab bar pads for the bottom safe area, so the column does not.
 *
 * Not a route for the first release: the board is made up (src/leaderboard), so its tab is hidden
 * until real rankings exist. To bring it back, add `src/app/(tabs)/leaderboard.tsx` that renders
 * this screen and a `leaderboard` TabTrigger in `src/app/(tabs)/_layout.tsx`.
 */
export function LeaderboardScreen() {
  const { width } = useWindowDimensions();
  const padding = useScreenPadding({ bottomInset: false });
  const { rows, playerRow, boardKey } = useLeaderboard();
  useScreenView('leaderboard');

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <GameText
          variant={width >= Layout.compactBreakpoint ? 'title' : 'heading'}
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={TITLE_MIN_FONT_SCALE}
          style={styles.title}>
          {LEADERBOARD_TITLE}
        </GameText>
        <ScrollView key={boardKey} style={styles.scroll} contentContainerStyle={styles.list}>
          <LeaderboardPodium rows={rows.slice(0, PODIUM_SIZE)} />
          {rows.slice(PODIUM_SIZE).map((row) => (
            <LeaderboardListRow key={row.rank} row={row} />
          ))}
        </ScrollView>
        {playerRow ? <YourRankBar row={playerRow} /> : null}
      </View>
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
  title: {
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  list: {
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
});
