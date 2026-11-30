import { StyleSheet, View } from 'react-native';

import { type AccountPlacement, signInWithGoogle, useAccount } from '@/account';
import { AccountNote } from '@/components/account/account-note';
import { PillButton } from '@/components/ui/pill-button';
import { Spacing } from '@/constants/theme';
import {
  SIGN_IN_ACCESSIBILITY_LABEL,
  SIGN_IN_LABEL,
  signInFailureText,
  signInNoteText,
  SIGNING_IN_LABEL,
} from '@/game-ui/account-model';

type SignInButtonProps = {
  placement: AccountPlacement;
  /** Also disabled while this is true (the pop-up's own rules). */
  disabled?: boolean;
};

/**
 * SIGN IN WITH GOOGLE, the full card width: disabled unless sign-in is available and nothing is
 * busy, and reading "SIGNING IN…" while a sign-in runs.
 */
export function SignInButton({ placement, disabled = false }: SignInButtonProps) {
  const account = useAccount();
  const isSigningIn = account.busy === 'signIn';

  return (
    <View style={styles.fullWidth}>
      <PillButton
        size="md"
        variant="green"
        icon="google"
        fitLabel
        label={isSigningIn ? SIGNING_IN_LABEL : SIGN_IN_LABEL}
        accessibilityLabel={SIGN_IN_ACCESSIBILITY_LABEL}
        disabled={disabled || account.signIn !== 'available' || account.busy !== null}
        onPress={() => {
          signInWithGoogle(placement);
        }}
      />
    </View>
  );
}

/**
 * The guest's sign-in row in Settings and Profile: the button, then U1 or U2 while sign-in is off
 * or not connected, and a failed sign-in's notice when it started here.
 */
export function AccountSignInBlock({ placement }: { placement: AccountPlacement }) {
  const account = useAccount();
  const note = signInNoteText(account.signIn);
  const failure = signInFailureText(account.notice, placement);

  return (
    <View style={styles.block}>
      <SignInButton placement={placement} />
      {note === null ? null : <AccountNote text={note} />}
      {failure === null ? null : <AccountNote text={failure} announce />}
    </View>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    alignSelf: 'stretch',
  },
  block: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
