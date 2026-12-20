import {
  Button,
  Card,
  IconButton,
  Text,
  useThemedStyles,
  type Theme,
} from '@mukeshbuwade1/game-ui';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import { useAccount } from '@/account';
import { NameField } from '@/components/me/name-field';
import { announceAfterCurrentSpeech, moveAccessibilityFocus } from '@/game-ui/accessibility';
import {
  displayNameErrorText,
  NAME_SAVE_FAILED_TEXT,
  NAME_SAVED_ANNOUNCEMENT,
  nameAccessibilityLabel,
} from '@/game-ui/profile-model';
import { useDisplayName } from '@/hooks/use-player';
import { setDisplayName } from '@/player/actions';
import { validateDisplayName } from '@/player/display-name';

const AVATAR = 56;
/** After editing closes, focus moves to the name once its view has mounted natively. */
const FOCUS_RETURN_DELAY_MS = 150;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    profile: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    avatar: {
      width: AVATAR,
      height: AVATAR,
      borderRadius: AVATAR / 2,
      backgroundColor: t.colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    grow: { flex: 1, gap: 2 },
    actions: { flexDirection: 'row', gap: t.space.sm },
    action: { flex: 1 },
  });

/** Set when editing closes, so focus returns to the name; after a save, "Name saved." follows. */
type FocusReturn = { announceSaved: boolean };

/** "Guest player", or the Google account's email (or "Signed in with Google" without one). */
function useAccountSubtitle(): string {
  const account = useAccount();
  if (account.kind !== 'google') {
    return 'Guest player';
  }
  return account.email ?? 'Signed in with Google';
}

/**
 * Me's player card: the initial, the name and the account, with an edit button. Editing swaps the
 * card's content for the name field with Save and Cancel. Save stores the cleaned name only when
 * it passes `validateDisplayName`; a refused name stays in the field with its error shown and
 * announced.
 */
export function ProfileCard() {
  const styles = useThemedStyles(makeStyles);
  const displayName = useDisplayName();
  const subtitle = useAccountSubtitle();
  const nameRef = useRef<ViewInstance>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focusReturn, setFocusReturn] = useState<FocusReturn | null>(null);

  useEffect(() => {
    if (focusReturn === null) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      moveAccessibilityFocus(nameRef.current);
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
  }

  function leaveEditing(announceSaved: boolean) {
    setDraft(null);
    setError(null);
    setFocusReturn({ announceSaved });
  }

  function refuse(text: string) {
    setError(text);
    announceAfterCurrentSpeech(text);
  }

  function save(name: string) {
    const check = validateDisplayName(name);
    if (!check.ok) {
      refuse(displayNameErrorText(check.reason));
    } else if (!setDisplayName(check.name)) {
      refuse(NAME_SAVE_FAILED_TEXT);
    } else {
      leaveEditing(true);
    }
  }

  if (draft !== null) {
    return (
      <Card>
        <Text variant="headline" heading>
          Your name
        </Text>
        <NameField
          value={draft}
          error={error}
          onChangeText={(text) => {
            setDraft(text);
            setError(null);
          }}
          onSubmit={() => save(draft)}
        />
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Cancel" variant="secondary" onPress={() => leaveEditing(false)} />
          </View>
          <View style={styles.action}>
            <Button label="Save" onPress={() => save(draft)} />
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.profile}>
        <View aria-hidden style={styles.avatar}>
          <Text variant="title" tone="accent">
            {displayName.slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={styles.grow}>
          <View ref={nameRef} accessible accessibilityLabel={nameAccessibilityLabel(displayName)}>
            <Text variant="headline" numberOfLines={1}>
              {displayName}
            </Text>
          </View>
          <Text variant="label" tone="muted" numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <IconButton icon="edit" label="Edit name" variant="soft" onPress={startEditing} />
      </View>
    </Card>
  );
}
