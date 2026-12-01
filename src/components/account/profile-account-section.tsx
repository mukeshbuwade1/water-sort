import { StyleSheet, View } from 'react-native';

import { useAccount } from '@/account';
import { AccountSignInBlock } from '@/components/account/account-sign-in-block';
import { RateUsButton } from '@/components/account/rate-us-button';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { Spacing } from '@/constants/theme';
import {
  ACCOUNT_HEADING,
  DELETE_ACCOUNT_ACCESSIBILITY_LABEL,
  DELETE_ACCOUNT_LABEL,
  emailAccessibilityLabel,
  SIGN_IN_PITCH_TEXT,
  SIGN_OUT_ACCESSIBILITY_LABEL,
  SIGN_OUT_LABEL,
  SIGNED_IN_TEXT,
} from '@/game-ui/account-model';

export type ProfileAccountActions = {
  /** SIGN OUT: opens the SIGN OUT confirm panel. */
  onSignOut: () => void;
  /** DELETE ACCOUNT: opens the DELETE ACCOUNT confirm panel. */
  onDeleteAccount: () => void;
};

function SignedInAccount({ onSignOut, onDeleteAccount }: ProfileAccountActions) {
  const { email, busy } = useAccount();

  return (
    <>
      <View style={styles.identity}>
        <GameText tone="dark" style={styles.centered}>
          {SIGNED_IN_TEXT}
        </GameText>
        {email === null ? null : (
          <GameText
            variant="label"
            tone="dark"
            numberOfLines={1}
            ellipsizeMode="middle"
            accessibilityLabel={emailAccessibilityLabel(email)}
            style={styles.centered}>
            {email}
          </GameText>
        )}
      </View>
      <View style={styles.actions}>
        <PillButton
          size="md"
          variant="violet"
          icon="logout"
          label={SIGN_OUT_LABEL}
          accessibilityLabel={SIGN_OUT_ACCESSIBILITY_LABEL}
          disabled={busy !== null}
          onPress={onSignOut}
        />
        <PillButton
          size="md"
          variant="red"
          icon="delete-forever"
          fitLabel
          label={DELETE_ACCOUNT_LABEL}
          accessibilityLabel={DELETE_ACCOUNT_ACCESSIBILITY_LABEL}
          disabled={busy !== null}
          onPress={onDeleteAccount}
        />
      </View>
    </>
  );
}

/**
 * Profile's ACCOUNT section (Android only), under the stats: the pitch and SIGN IN WITH GOOGLE for
 * a guest, or the Google account with SIGN OUT and DELETE ACCOUNT; then RATE US.
 */
export function ProfileAccountSection({ onSignOut, onDeleteAccount }: ProfileAccountActions) {
  const account = useAccount();

  return (
    <View style={styles.section}>
      <GameText variant="label" tone="dark" accessibilityRole="header" style={styles.centered}>
        {ACCOUNT_HEADING}
      </GameText>
      {account.kind === 'google' ? (
        <SignedInAccount onSignOut={onSignOut} onDeleteAccount={onDeleteAccount} />
      ) : (
        <>
          <GameText variant="label" tone="dark" style={styles.centered}>
            {SIGN_IN_PITCH_TEXT}
          </GameText>
          <AccountSignInBlock placement="profile" />
        </>
      )}
      <RateUsButton placement="profile" />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    alignSelf: 'stretch',
    gap: Spacing.three,
  },
  identity: {
    alignSelf: 'stretch',
    gap: Spacing.one,
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
});
