import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { GameTabBar, GameTabButton } from '@/components/navigation/game-tab-bar';

/**
 * Home is the first tab in history, so Android back from Shop returns to it. The Leaderboard tab is
 * hidden for the first release (see src/components/leaderboard/leaderboard-screen.tsx).
 */
export const unstable_settings = { anchor: 'index' };

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <GameTabBar>
          <TabTrigger name="shop" href="/shop" asChild>
            <GameTabButton icon="storefront" label="Shop" />
          </TabTrigger>
          <TabTrigger name="index" href="/" asChild>
            <GameTabButton icon="home-variant" label="Home" />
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
