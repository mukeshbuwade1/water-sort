import { GameHeader, IconButton } from '@mukeshbuwade1/game-ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { clearAccountNotice } from '@/account';
import { useScreenView } from '@/analytics';
import { AccountConfirmPanel } from '@/components/account/account-confirm-panel';
import { AccountSection } from '@/components/me/account-section';
import { PlayerStats } from '@/components/me/player-stats';
import { ProfileCard } from '@/components/me/profile-card';
import { type AccountConfirmMode } from '@/game-ui/account-model';
import { VioletScreen } from '@/kit/violet-screen';

/**
 * Me, on the violet like Home, with Back to Home: the player's name (which they can edit), their stats and their account. Sign out and Delete
 * account ask first, in a confirmation over this screen.
 */
export default function MeScreen() {
  const router = useRouter();
  const [confirm, setConfirm] = useState<AccountConfirmMode | null>(null);
  useScreenView('me');

  // A notice from an earlier visit (such as a failed sign-in) does not show again.
  useFocusEffect(
    useCallback(() => {
      clearAccountNotice();
    }, []),
  );

  return (
    <VioletScreen scroll inTabs>
      <GameHeader
        title="Me"
        onBack={() => router.navigate('/')}
        right={
          <IconButton
            icon="settings"
            label="Settings"
            variant="surface"
            onPress={() => router.navigate('/settings')}
          />
        }
      />
      <ProfileCard />
      <PlayerStats />
      <AccountSection
        onSignOut={() => setConfirm('signOut')}
        onDeleteAccount={() => setConfirm('delete')}
      />
      <AccountConfirmPanel
        visible={confirm === 'signOut'}
        mode="signOut"
        onCancel={() => setConfirm(null)}
        onDone={() => setConfirm(null)}
      />
      <AccountConfirmPanel
        visible={confirm === 'delete'}
        mode="delete"
        onCancel={() => setConfirm(null)}
        onDone={() => setConfirm(null)}
      />
    </VioletScreen>
  );
}
