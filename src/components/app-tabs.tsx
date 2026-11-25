import { NativeTabs } from 'expo-router/native-tabs';

import { GameColors } from '@/constants/theme';

export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={GameColors.backgroundTop}
      indicatorColor={GameColors.violetBottom}
      tintColor={GameColors.gold}
      labelStyle={{
        default: { color: GameColors.panelCard },
        selected: { color: GameColors.white },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
