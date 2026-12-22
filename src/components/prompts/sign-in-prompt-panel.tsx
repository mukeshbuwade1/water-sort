import { Button, Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type AccountNotice, clearAccountNotice, signInWithGoogle, useAccount } from '@/account';
import {
  CONTINUE_LABEL,
  NOT_NOW_LABEL,
  SIGN_IN_ACCESSIBILITY_LABEL,
  SIGN_IN_PITCH_TEXT,
  SIGN_IN_PROMPT_SUCCESS_TEXT,
  SIGN_IN_PROMPT_TITLE,
  signInFailureText,
  signInNoteText,
} from '@/game-ui/account-model';
import { continueAccessibilityLabel } from '@/game-ui/level-outcome';
import { KitPopup } from '@/kit/kit-popup';
import { NoteLine } from '@/kit/note-line';
import { type SignInPromptAnswer } from '@/prompts';

type SignInPromptPanelProps = {
  visible: boolean;
  /** The level just completed, for Continue's hint. */
  level: number;
  /** The pop-up is finished: the host closes it, records the answer and moves on. */
  onDone: (answer: SignInPromptAnswer) => void;
};

const BADGE_SIZE = 72;
const CLOUD_SIZE = 36;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    badge: {
      alignSelf: 'center',
      width: BADGE_SIZE,
      height: BADGE_SIZE,
      borderRadius: BADGE_SIZE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.accentSoft,
    },
  });

function isPromptSignIn(notice: AccountNotice | null): boolean {
  return notice?.kind === 'signedIn' && notice.placement === 'prompt';
}

/**
 * Save your progress, between levels over the level complete popup: Sign in with Google or Not
 * now. Sign-in is disabled, with the reason under it, unless it is available and nothing is busy.
 * A cancelled sign-in leaves it as it was; a failed one shows its notice; a successful one swaps
 * the content for the confirmation and Continue. While signing in, nothing can close it.
 */
export function SignInPromptPanel({ visible, level, onDone }: SignInPromptPanelProps) {
  const styles = useThemedStyles(makeStyles);
  const account = useAccount();
  const [isSignedIn, setIsSignedIn] = useState(false);
  const isBusy = account.busy === 'signIn';
  if (visible && !isSignedIn && isPromptSignIn(account.notice)) {
    setIsSignedIn(true);
  }
  const failure = isSignedIn ? null : signInFailureText(account.notice, 'prompt');
  const note = signInNoteText(account.signIn);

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
    <KitPopup visible={visible} title={SIGN_IN_PROMPT_TITLE} onClose={close}>
      {isSignedIn ? (
        <>
          <Text align="center">{SIGN_IN_PROMPT_SUCCESS_TEXT}</Text>
          <Button
            label={CONTINUE_LABEL}
            icon="play"
            feedback="start"
            accessibilityHint={continueAccessibilityLabel(level)}
            onPress={() => finish('signed_in')}
          />
        </>
      ) : (
        <>
          <View aria-hidden style={styles.badge}>
            <Icon name="cloud" size={CLOUD_SIZE} />
          </View>
          <Text align="center">{SIGN_IN_PITCH_TEXT}</Text>
          <Button
            label={isBusy ? 'Signing in…' : SIGN_IN_ACCESSIBILITY_LABEL}
            disabled={account.signIn !== 'available' || account.busy !== null}
            onPress={() => {
              signInWithGoogle('prompt');
            }}
          />
          <Button label={NOT_NOW_LABEL} variant="ghost" disabled={isBusy} onPress={close} />
          {note === null ? null : <NoteLine text={note} />}
          {failure === null ? null : <NoteLine text={failure} announce />}
        </>
      )}
    </KitPopup>
  );
}
