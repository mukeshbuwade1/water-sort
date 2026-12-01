import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { useAccount } from '@/account';
import { AccountSignInBlock } from '@/components/account/account-sign-in-block';
import { RateUsButton } from '@/components/account/rate-us-button';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Spacing } from '@/constants/theme';
import { MANAGE_IN_PROFILE_TEXT, SIGNED_IN_TEXT } from '@/game-ui/account-model';

const ICON_SIZE = 28;

/** Settings' view of a linked account: account management itself is in Profile. */
function SignedInRow() {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${SIGNED_IN_TEXT}. ${MANAGE_IN_PROFILE_TEXT}`}
      style={styles.signedIn}>
      <MaterialCommunityIcons
        aria-hidden
        name="check-circle"
        size={ICON_SIZE}
        color={GameColors.greenBottom}
      />
      <View style={styles.signedInText}>
        <GameText tone="dark">{SIGNED_IN_TEXT}</GameText>
        <GameText variant="label" tone="dark">
          {MANAGE_IN_PROFILE_TEXT}
        </GameText>
      </View>
    </View>
  );
}

/**
 * Settings' account rows (Android only): SIGN IN WITH GOOGLE for a guest, or the signed-in line,
 * then RATE US.
 */
export function SettingsAccountSection() {
  const account = useAccount();

  return (
    <>
      {account.kind === 'google' ? <SignedInRow /> : <AccountSignInBlock placement="settings" />}
      <RateUsButton placement="settings" />
    </>
  );
}

const styles = StyleSheet.create({
  signedIn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  signedInText: {
    flexShrink: 1,
  },
});
