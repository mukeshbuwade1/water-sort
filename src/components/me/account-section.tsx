import { ListRow, ListSection, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { type ReactElement } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useAccount } from '@/account';
import { PLAY_STORE_FAILED_TEXT } from '@/game-ui/account-model';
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
  });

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
 * Me's account: on Android, Rate us, and Sign out and Delete account for a Google account (plain
 * rows while an account action runs). Players aren't asked to sign in here: Play Games will sign
 * them in by itself. A guest on any platform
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
    <View style={styles.block}>
      <ListSection title="Account">{rows}</ListSection>
      {rateFailed ? <NoteLine text={PLAY_STORE_FAILED_TEXT} announce /> : null}
      {pageFailed ? <NoteLine text={WEBSITE_FAILED_TEXT} announce /> : null}
    </View>
  );
}
