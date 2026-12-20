import { TabBar, TabBarItem } from '@mukeshbuwade1/game-ui';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

/**
 * Home is the first tab in history, so Android back from Shop or Me returns to it. The tab bar is
 * the shared kit's, so it matches the other games. The Leaderboard tab is hidden for the first
 * release (see src/components/leaderboard/leaderboard-screen.tsx).
 */
export const unstable_settings = { anchor: 'index' };

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabBarItem icon="home" label="Home" />
          </TabTrigger>
          <TabTrigger name="shop" href="/shop" asChild>
            <TabBarItem icon="shop" label="Shop" />
          </TabTrigger>
          <TabTrigger name="me" href="/me" asChild>
            <TabBarItem icon="profile" label="Me" />
          </TabTrigger>
        </TabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
});
