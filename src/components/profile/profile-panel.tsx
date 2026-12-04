import { type Ref, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, type PressableInstance, StyleSheet, View } from 'react-native';

import { clearAccountNotice, useAccount } from '@/account';
import {
  type ProfileAccountActions,
  ProfileAccountSection,
} from '@/components/account/profile-account-section';
import { NameEditor, type NameEditorError } from '@/components/profile/name-editor';
import { ProfileAvatar } from '@/components/profile/profile-avatar';
import { ProfileStats } from '@/components/profile/profile-stats';
import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { WebsiteLinks } from '@/components/website/website-links';
import { Spacing } from '@/constants/theme';
import { announceAfterCurrentSpeech, moveAccessibilityFocus } from '@/game-ui/accessibility';
import {
  displayNameErrorText,
  NAME_SAVE_FAILED_TEXT,
  NAME_SAVED_ANNOUNCEMENT,
  nameAccessibilityLabel,
  PROFILE_PANEL_TITLE,
} from '@/game-ui/profile-model';
import { useDisplayName } from '@/hooks/use-player';
import { setDisplayName } from '@/player/actions';
import { validateDisplayName } from '@/player/display-name';

type ProfilePanelProps = ProfileAccountActions & {
  visible: boolean;
  /** The close button, Android back and Escape; an unsaved name is discarded. */
  onClose: () => void;
};

/** A long name shrinks to half size before it is cut off (web cannot shrink, so it is cut off). */
const NAME_MIN_FONT_SCALE = 0.5;
/** After edit mode closes, focus moves to EDIT once the view-mode button has mounted natively. */
const FOCUS_RETURN_DELAY_MS = 150;

/** Set when edit mode closes, so focus returns to EDIT; after a save, "Name saved." follows. */
type FocusReturn = { announceSaved: boolean };

/**
 * Home's PROFILE panel: the avatar, the display name with EDIT, and five progress stats, then (on
 * Android) the ACCOUNT section and RATE US, then the website links (with "Delete my data" for a
 * guest, whose player ID the deletion request needs). EDIT swaps them for the name editor. The editor's state
 * lives in the content, which the Modal unmounts once the panel has closed, so every open starts
 * in view mode. The content scrolls when it is taller than the screen.
 */
export function ProfilePanel({ visible, onClose, onSignOut, onDeleteAccount }: ProfilePanelProps) {
  // A notice from an earlier visit (such as a failed sign-in) does not show again.
  useEffect(() => {
    if (visible) {
      clearAccountNotice();
    }
  }, [visible]);

  function handleClose() {
    Keyboard.dismiss();
    onClose();
  }

  return (
    <GamePanel
      visible={visible}
      title={PROFILE_PANEL_TITLE}
      avoidKeyboard
      scrollable
      onClose={handleClose}>
      <ProfileContent onSignOut={onSignOut} onDeleteAccount={onDeleteAccount} />
    </GamePanel>
  );
}

/**
 * View or edit mode. SAVE stores the cleaned name only when it passes `validateDisplayName`; a
 * refused name stays in the field with its error shown and announced.
 */
function ProfileContent({ onSignOut, onDeleteAccount }: ProfileAccountActions) {
  const displayName = useDisplayName();
  const editRef = useRef<PressableInstance>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<NameEditorError | null>(null);
  const [focusReturn, setFocusReturn] = useState<FocusReturn | null>(null);

  useEffect(() => {
    if (focusReturn === null) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      moveAccessibilityFocus(editRef.current);
      if (focusReturn.announceSaved) {
        announceAfterCurrentSpeech(NAME_SAVED_ANNOUNCEMENT);
      }
    }, FOCUS_RETURN_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [focusReturn]);

  function startEditing() {
    setDraft(displayName);
    setError(null);
    setFocusReturn(null);
    setIsEditing(true);
  }

  function leaveEditing(announceSaved: boolean) {
    setIsEditing(false);
    setError(null);
    setFocusReturn({ announceSaved });
  }

  function changeDraft(text: string) {
    setDraft(text);
    setError(null);
  }

  function save() {
    const check = validateDisplayName(draft);
    if (!check.ok) {
      setError(check.reason);
      announceAfterCurrentSpeech(displayNameErrorText(check.reason));
      return;
    }
    if (!setDisplayName(check.name)) {
      setError('saveFailed');
      announceAfterCurrentSpeech(NAME_SAVE_FAILED_TEXT);
      return;
    }
    leaveEditing(true);
  }

  if (isEditing) {
    return (
      <NameEditor
        draft={draft}
        error={error}
        onChangeDraft={changeDraft}
        onSave={save}
        onCancel={() => leaveEditing(false)}
      />
    );
  }
  return (
    <ProfileView
      name={displayName}
      editRef={editRef}
      onEdit={startEditing}
      onSignOut={onSignOut}
      onDeleteAccount={onDeleteAccount}
    />
  );
}

type ProfileViewProps = ProfileAccountActions & {
  name: string;
  editRef: Ref<PressableInstance>;
  onEdit: () => void;
};

function ProfileView({ name, editRef, onEdit, onSignOut, onDeleteAccount }: ProfileViewProps) {
  const account = useAccount();
  return (
    <>
      <ProfileAvatar />
      <View style={styles.nameRow}>
        <GameText
          variant="heading"
          tone="dark"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={NAME_MIN_FONT_SCALE}
          ellipsizeMode="tail"
          accessibilityLabel={nameAccessibilityLabel(name)}
          style={styles.name}>
          {name}
        </GameText>
        <RoundIconButton
          ref={editRef}
          size="sm"
          icon="pencil"
          accessibilityLabel="Edit name"
          onPress={onEdit}
        />
      </View>
      <ProfileStats />
      {Platform.OS === 'android' ? (
        <ProfileAccountSection onSignOut={onSignOut} onDeleteAccount={onDeleteAccount} />
      ) : null}
      <WebsiteLinks screen="profile" showDeleteData={account.kind === 'guest'} />
    </>
  );
}

const styles = StyleSheet.create({
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  name: {
    flexShrink: 1,
  },
});
