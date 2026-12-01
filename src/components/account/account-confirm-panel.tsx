import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  type AccountNotice,
  clearAccountNotice,
  deleteAccount,
  signOutAccount,
  useAccount,
} from '@/account';
import { AccountNote } from '@/components/account/account-note';
import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { type IconName } from '@/components/ui/round-icon-button';
import { Spacing } from '@/constants/theme';
import {
  accountConfirmContent,
  type AccountConfirmMode,
  accountNoticeText,
  CANCEL_ACCESSIBILITY_LABEL,
  CANCEL_LABEL,
  OK_LABEL,
} from '@/game-ui/account-model';

type AccountConfirmPanelProps = {
  visible: boolean;
  mode: AccountConfirmMode;
  /** CANCEL, the close button and Android back while not busy: back to Profile. */
  onCancel: () => void;
  /** OK after a success, the close button and back: every panel closes. */
  onDone: () => void;
};

const SUCCESS: Readonly<Record<AccountConfirmMode, AccountNotice['kind']>> = {
  signOut: 'signedOut',
  delete: 'deleted',
};
const FAILURE: Readonly<Record<AccountConfirmMode, AccountNotice['kind']>> = {
  signOut: 'signOutFailed',
  delete: 'deleteFailed',
};
const CONFIRM_ICON: Readonly<Record<AccountConfirmMode, IconName>> = {
  signOut: 'logout',
  delete: 'delete-forever',
};

/**
 * Follows the account notice while the panel shows, and keeps the last one while it fades out, so
 * the success view does not flip back to the question as the panel closes.
 */
function useShownNotice(visible: boolean, notice: AccountNotice | null): AccountNotice | null {
  const [shown, setShown] = useState<AccountNotice | null>(notice);
  if (visible && notice !== shown) {
    setShown(notice);
  }
  return visible ? notice : shown;
}

/**
 * The SIGN OUT and DELETE ACCOUNT confirm panels (Table T). While the action runs, both buttons
 * are disabled and the panel cannot be closed; a failure shows its notice under the buttons; a
 * success swaps the content for the success text and OK.
 */
export function AccountConfirmPanel({ visible, mode, onCancel, onDone }: AccountConfirmPanelProps) {
  const account = useAccount();
  const notice = useShownNotice(visible, account.notice);
  const content = accountConfirmContent(mode);
  // The busy values for these two actions are the modes themselves.
  const isBusy = account.busy === mode;
  const isDone = notice?.kind === SUCCESS[mode];
  const failure = notice?.kind === FAILURE[mode] ? accountNoticeText(notice) : null;

  function done() {
    onDone();
    clearAccountNotice();
  }

  function close() {
    if (isBusy) {
      return;
    }
    if (isDone) {
      done();
      return;
    }
    onCancel();
  }

  function confirm() {
    if (mode === 'signOut') {
      signOutAccount();
    } else {
      deleteAccount();
    }
  }

  return (
    <GamePanel visible={visible} title={content.title} scrollable onClose={close}>
      {isDone ? (
        <>
          <GameText tone="dark" style={styles.centered}>
            {content.successText}
          </GameText>
          <PillButton
            size="md"
            variant="green"
            label={OK_LABEL}
            accessibilityLabel="OK"
            onPress={done}
          />
        </>
      ) : (
        <>
          <GameText tone="dark" style={styles.centered}>
            {content.body}
          </GameText>
          {content.note === null ? null : (
            <GameText variant="label" tone="dark" style={styles.centered}>
              {content.note}
            </GameText>
          )}
          <View style={styles.actions}>
            <PillButton
              size="md"
              variant="red"
              icon={CONFIRM_ICON[mode]}
              fitLabel
              label={isBusy ? content.confirmBusyLabel : content.confirmLabel}
              accessibilityLabel={content.confirmAccessibilityLabel}
              disabled={isBusy}
              onPress={confirm}
            />
            <PillButton
              size="md"
              variant="violet"
              label={CANCEL_LABEL}
              accessibilityLabel={CANCEL_ACCESSIBILITY_LABEL}
              disabled={isBusy}
              onPress={close}
            />
          </View>
          {failure === null ? null : <AccountNote text={failure} announce />}
        </>
      )}
    </GamePanel>
  );
}

const styles = StyleSheet.create({
  centered: {
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
