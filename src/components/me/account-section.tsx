import {
  Button,
  Card,
  Icon,
  ListRow,
  ListSection,
  Text,
  useThemedStyles,
  type Theme,
} from '@mukeshbuwade1/game-ui';
import { type ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { signInWithGoogle, useAccount } from '@/account';
import {
  PLAY_STORE_FAILED_TEXT,
  SIGN_IN_ACCESSIBILITY_LABEL,
  SIGN_IN_PITCH_TEXT,
  signInFailureText,
  signInNoteText,
} from '@/game-ui/account-model';
import { useOpenWebsite, WEBSITE_FAILED_TEXT } from '@/hooks/use-open-website';
import { useRateUs } from '@/hooks/use-rate-us';
import { NoteLine } from '@/kit/note-line';

export type AccountActions = {
  /** Sign out: opens the sign-out confirmation. */
  onSignOut: () => void;
  /** Delete account: opens the delete confirmation. */
  onDeleteAccount: () => void;
};

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    block: { gap: t.space.sm },
    pitch: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    grow: { flex: 1, gap: 2 },
  });

/**
 * Android's sign-in card for a guest: why to sign in, and Sign in with Google, which is disabled
 * unless sign-in is available and nothing is busy. The reason it is off, or a failed sign-in that
 * started here, follows.
 */
function SignInCard() {
  const styles = useThemedStyles(makeStyles);
  const account = useAccount();
  const note = signInNoteText(account.signIn);
  const failure = signInFailureText(account.notice, 'profile');

  return (
    <View style={styles.block}>
      <Card variant="soft">
        <View style={styles.pitch}>
          <Icon name="cloud" size={32} />
          <View style={styles.grow}>
            <Text variant="headline" heading>
              Keep your progress safe
            </Text>
            <Text tone="muted">{SIGN_IN_PITCH_TEXT}</Text>
          </View>
        </View>
        <Button
          label={account.busy === 'signIn' ? 'Signing in…' : SIGN_IN_ACCESSIBILITY_LABEL}
          disabled={account.signIn !== 'available' || account.busy !== null}
          onPress={() => {
            signInWithGoogle('profile');
          }}
        />
      </Card>
      {note === null ? null : <NoteLine text={note} />}
      {failure === null ? null : <NoteLine text={failure} announce />}
    </View>
  );
}

type RowOptions = AccountActions & {
  isAndroid: boolean;
  isGoogle: boolean;
  /** An account action is running, so Sign out and Delete account can't be pressed. */
  isBusy: boolean;
  rate: () => void;
  openDeleteData: () => void;
};

/** The account list's rows, as an array so the list can draw a divider between each. */
function accountRows(options: RowOptions): ReactElement[] {
  const { isAndroid, isGoogle, isBusy } = options;
  const rows: ReactElement[] = [];
  if (isAndroid) {
    rows.push(<ListRow key="rate" icon="star" label="Rate us" onPress={options.rate} />);
  }
  if (isAndroid && isGoogle) {
    rows.push(
      <ListRow
        key="signOut"
        icon="logout"
        label="Sign out"
        onPress={isBusy ? undefined : options.onSignOut}
      />,
      <ListRow
        key="delete"
        icon="trash"
        label="Delete account"
        tone="danger"
        onPress={isBusy ? undefined : options.onDeleteAccount}
      />,
    );
  }
  if (!isGoogle) {
    rows.push(
      <ListRow
        key="deleteData"
        icon="trash"
        label="Delete my data"
        tone="danger"
        external
        onPress={options.openDeleteData}
      />,
    );
  }
  return rows;
}

/**
 * Me's account: on Android, the sign-in card for a guest, then Rate us, and Sign out and Delete
 * account for a Google account (plain rows while an account action runs). A guest on any platform
 * can ask the website to delete their data, which needs their player ID.
 */
export function AccountSection({ onSignOut, onDeleteAccount }: AccountActions) {
  const styles = useThemedStyles(makeStyles);
  const account = useAccount();
  const { rate, hasFailed: rateFailed } = useRateUs('profile');
  const { open, hasFailed: pageFailed } = useOpenWebsite('profile');
  const isAndroid = Platform.OS === 'android';
  const isGoogle = account.kind === 'google';
  const rows = accountRows({
    isAndroid,
    isGoogle,
    isBusy: account.busy !== null,
    rate,
    openDeleteData: () => open('delete-account'),
    onSignOut,
    onDeleteAccount,
  });

  return (
    <>
      {isAndroid && !isGoogle ? <SignInCard /> : null}
      <View style={styles.block}>
        <ListSection title="Account">{rows}</ListSection>
        {rateFailed ? <NoteLine text={PLAY_STORE_FAILED_TEXT} announce /> : null}
        {pageFailed ? <NoteLine text={WEBSITE_FAILED_TEXT} announce /> : null}
      </View>
    </>
  );
}
