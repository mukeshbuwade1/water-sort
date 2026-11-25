import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { GameTabBar, GameTabButton } from '@/components/navigation/game-tab-bar';

/** Home is the first tab in history, so Android back from Shop or Leaderboard returns to it. */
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
          <TabTrigger name="leaderboard" href="/leaderboard" asChild>
            <GameTabButton icon="podium" label="Leaderboard" />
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
