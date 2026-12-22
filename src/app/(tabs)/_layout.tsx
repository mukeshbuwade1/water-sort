import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { GameTabBar, GameTabItem } from '@/kit/game-tab-bar';

/**
 * Home is the first tab in history, so Android back from Shop or Me returns to it. The tab bar is
 * the kit's, in Water Sort's violet (`src/kit/game-tab-bar.tsx`). The Leaderboard tab is hidden for
 * the first release (see src/components/leaderboard/leaderboard-screen.tsx).
 */
export const unstable_settings = { anchor: 'index' };

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <GameTabBar>
          <TabTrigger name="index" href="/" asChild>
            <GameTabItem icon="home" label="Home" />
          </TabTrigger>
          <TabTrigger name="shop" href="/shop" asChild>
            <GameTabItem icon="shop" label="Shop" />
          </TabTrigger>
          <TabTrigger name="me" href="/me" asChild>
            <GameTabItem icon="profile" label="Me" />
          </TabTrigger>
        </GameTabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
});
