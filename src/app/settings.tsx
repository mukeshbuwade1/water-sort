import { GameHeader, Screen } from '@mukeshbuwade1/game-ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

import { clearAccountNotice } from '@/account';
import { useScreenView } from '@/analytics';
import {
  AccountSettingsSection,
  GameSettingsSection,
  HelpSettingsSection,
  SettingsFooter,
} from '@/components/settings/settings-sections';
import { useKitStatusBar } from '@/kit/use-kit-status-bar';

/**
 * Settings, opened from the gear on Home and Me: Sound, Music and Vibration, the account rows and
 * Rate us on Android, help links, Google's privacy options when they apply, and the policy links.
 * The game screen keeps its own settings popup, with Home and Replay.
 */
export default function SettingsScreen() {
  const router = useRouter();
  useScreenView('settings');
  useKitStatusBar();

  // A notice from an earlier visit (such as a failed sign-in) does not show again.
  useFocusEffect(
    useCallback(() => {
      clearAccountNotice();
    }, []),
  );

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.navigate('/');
    }
  }

  return (
    <Screen scroll>
      <GameHeader title="Settings" onBack={goBack} />
      <GameSettingsSection />
      {Platform.OS === 'android' ? <AccountSettingsSection /> : null}
      <HelpSettingsSection />
      <SettingsFooter />
    </Screen>
  );
}
