import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type AccountNotice, clearAccountNotice, useAccount } from '@/account';
import { AccountNote } from '@/components/account/account-note';
import { SignInButton } from '@/components/account/account-sign-in-block';
import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { GameColors, Spacing } from '@/constants/theme';
import {
  CONTINUE_LABEL,
  NOT_NOW_ACCESSIBILITY_LABEL,
  NOT_NOW_LABEL,
  SIGN_IN_PITCH_TEXT,
  SIGN_IN_PROMPT_SUCCESS_TEXT,
  SIGN_IN_PROMPT_TITLE,
  signInFailureText,
} from '@/game-ui/account-model';
import { continueAccessibilityLabel } from '@/game-ui/level-outcome';
import { type SignInPromptAnswer } from '@/prompts';

type SignInPromptPanelProps = {
  visible: boolean;
  /** The level just completed, for CONTINUE's label. */
  level: number;
  /** The pop-up is finished: the host closes it, records the answer and moves on. */
  onDone: (answer: SignInPromptAnswer) => void;
};

const ICON_SIZE = 56;

function isPromptSignIn(notice: AccountNotice | null): boolean {
  return notice?.kind === 'signedIn' && notice.placement === 'prompt';
}

/**
 * SAVE YOUR PROGRESS, between levels over COMPLETED!: SIGN IN WITH GOOGLE or NOT NOW. A cancelled
 * sign-in leaves it as it was; a failed one shows its notice; a successful one swaps the content
 * for the confirmation and CONTINUE. While signing in, nothing can close it.
 */
export function SignInPromptPanel({ visible, level, onDone }: SignInPromptPanelProps) {
  const account = useAccount();
  const [isSignedIn, setIsSignedIn] = useState(false);
  const isBusy = account.busy === 'signIn';
  if (visible && !isSignedIn && isPromptSignIn(account.notice)) {
    setIsSignedIn(true);
  }
  const failure = isSignedIn ? null : signInFailureText(account.notice, 'prompt');

  // A notice left by an earlier pop-up must not show in this one.
  useEffect(() => {
    if (visible) {
      clearAccountNotice();
    }
  }, [visible]);

  function finish(answer: SignInPromptAnswer) {
    onDone(answer);
    clearAccountNotice();
  }

  function close() {
    if (!isBusy) {
      finish(isSignedIn ? 'signed_in' : 'not_now');
    }
  }

  return (
    <GamePanel visible={visible} title={SIGN_IN_PROMPT_TITLE} onClose={close}>
      {isSignedIn ? (
        <>
          <GameText tone="dark" style={styles.centered}>
            {SIGN_IN_PROMPT_SUCCESS_TEXT}
          </GameText>
          <View style={styles.fullWidth}>
            <PillButton
              size="md"
              variant="green"
              icon="play"
              label={CONTINUE_LABEL}
              accessibilityLabel={continueAccessibilityLabel(level)}
              onPress={() => finish('signed_in')}
            />
          </View>
        </>
      ) : (
        <>
          <MaterialCommunityIcons
            aria-hidden
            name="cloud-upload"
            size={ICON_SIZE}
            color={GameColors.violetBottom}
          />
          <GameText tone="dark" style={styles.centered}>
            {SIGN_IN_PITCH_TEXT}
          </GameText>
          <View style={styles.actions}>
            <SignInButton placement="prompt" />
            <PillButton
              size="md"
              variant="violet"
              label={NOT_NOW_LABEL}
              accessibilityLabel={NOT_NOW_ACCESSIBILITY_LABEL}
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
  fullWidth: {
    alignSelf: 'stretch',
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
