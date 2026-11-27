import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type RefObject, useEffect, useEffectEvent, useRef } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  useWindowDimensions,
  View,
} from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { Fonts, GameColors, Layout, Radius, Spacing, Typography } from '@/constants/theme';
import {
  DISPLAY_NAME_HINT,
  DISPLAY_NAME_INPUT_MAX_LENGTH,
  displayNameErrorText,
  NAME_SAVE_FAILED_TEXT,
} from '@/game-ui/profile-model';
import { useMountValue } from '@/hooks/use-mount-value';
import { type DisplayNameError } from '@/player/display-name';

/** A refused name, or a valid one the store would not save. */
export type NameEditorError = DisplayNameError | 'saveFailed';

type NameEditorProps = {
  draft: string;
  /** Shown under the field in place of the hint, and turns its border red. */
  error: NameEditorError | null;
  onChangeDraft: (text: string) => void;
  /** SAVE and the keyboard's Done (Enter on web). */
  onSave: () => void;
  onCancel: () => void;
};

const FIELD_HEIGHT = 52;
const FIELD_BORDER = 2;
const ERROR_ICON_SIZE = 16;
/** The same cap GameText uses, so the field grows with the text around it. */
const MAX_FONT_SCALE = 1.2;
/** Long enough for iOS to finish focusing the new field and placing its caret. */
const SELECT_DELAY_MS = 100;

/**
 * iOS places the caret after the text once an auto-focused field has mounted, which undoes
 * `selectTextOnFocus`. So on native platforms, unless the player has already typed, the stored name
 * is selected again just after mounting (a no-op where it is still selected), and typing replaces
 * it. On web, react-native-web selects it on focus and its input has no `setSelection`.
 */
function useSelectInitialName(inputRef: RefObject<TextInputInstance | null>, draft: string) {
  const initialName = useMountValue(() => draft);
  const selectInitialName = useEffectEvent(() => {
    if (draft === initialName) {
      inputRef.current?.setSelection(0, initialName.length);
    }
  });

  useEffect(() => {
    if (Platform.OS === 'web') {
      return undefined;
    }
    const timeout = setTimeout(() => selectInitialName(), SELECT_DELAY_MS);
    return () => clearTimeout(timeout);
  }, []);
}

function messageText(error: NameEditorError): string {
  return error === 'saveFailed' ? NAME_SAVE_FAILED_TEXT : displayNameErrorText(error);
}

/**
 * The PROFILE panel's edit mode: the name field, a hint or error line, then SAVE and CANCEL. It is
 * compact so all of it fits above the keyboard on a small phone. Typing is never filtered or
 * rewritten; the name is checked only on SAVE. Autofill and suggestions are off, so the system does
 * not offer the player's real name or contacts.
 */
export function NameEditor({ draft, error, onChangeDraft, onSave, onCancel }: NameEditorProps) {
  const inputRef = useRef<TextInputInstance>(null);
  useSelectInitialName(inputRef, draft);

  return (
    <>
      <View style={styles.group}>
        {/* The field announces its own name, so the visible label is hidden from screen readers. */}
        <GameText variant="label" tone="dark" aria-hidden>
          YOUR NAME
        </GameText>
        <TextInput
          ref={inputRef}
          value={draft}
          onChangeText={onChangeDraft}
          accessibilityLabel="Display name"
          accessibilityHint={DISPLAY_NAME_HINT}
          autoFocus
          selectTextOnFocus
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          textContentType="none"
          importantForAutofill="no"
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={onSave}
          maxLength={DISPLAY_NAME_INPUT_MAX_LENGTH}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          placeholder="Enter a name"
          placeholderTextColor={GameColors.violetBottom}
          selectionColor={GameColors.violetBottom}
          cursorColor={GameColors.violetBottom}
          style={[styles.field, error === null ? null : styles.fieldError]}
        />
        <NameMessage error={error} />
      </View>
      <NameActions onSave={onSave} onCancel={onCancel} />
    </>
  );
}

/**
 * The hint, or the error after an alert icon so colour is not the only cue. The hint is hidden
 * from screen readers because the field's accessibility hint already says it.
 */
function NameMessage({ error }: { error: NameEditorError | null }) {
  if (error === null) {
    return (
      <GameText variant="label" tone="dark" numberOfLines={2} aria-hidden>
        {DISPLAY_NAME_HINT}
      </GameText>
    );
  }
  return (
    <View style={styles.message}>
      <View aria-hidden>
        <MaterialCommunityIcons
          name="alert-circle"
          size={ERROR_ICON_SIZE}
          color={GameColors.redEdge}
        />
      </View>
      <GameText variant="label" tone="dark" numberOfLines={2} style={styles.errorText}>
        {messageText(error)}
      </GameText>
    </View>
  );
}

/** SAVE and CANCEL side by side, or stacked full width below the compact breakpoint. */
function NameActions({ onSave, onCancel }: Pick<NameEditorProps, 'onSave' | 'onCancel'>) {
  const { width } = useWindowDimensions();
  const isCompact = width < Layout.compactBreakpoint;
  const slotStyle = isCompact ? null : styles.slot;

  return (
    <View style={[styles.actions, isCompact ? null : styles.actionsRow]}>
      <View style={slotStyle}>
        <PillButton
          size="md"
          variant="green"
          label="SAVE"
          accessibilityLabel="Save name"
          onPress={onSave}
        />
      </View>
      <View style={slotStyle}>
        <PillButton
          size="md"
          variant="violet"
          label="CANCEL"
          accessibilityLabel="Cancel"
          onPress={onCancel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    alignSelf: 'stretch',
    gap: Spacing.one,
  },
  field: {
    alignSelf: 'stretch',
    height: FIELD_HEIGHT,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: FIELD_BORDER,
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.cream,
    color: GameColors.ink,
    // No fontWeight (Lilita One has one weight) and no lineHeight (iOS misaligns a single line).
    fontFamily: Fonts.display,
    fontSize: Typography.body.fontSize,
  },
  fieldError: {
    borderColor: GameColors.redBottom,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  errorText: {
    flexShrink: 1,
    color: GameColors.redEdge,
  },
  actions: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  slot: {
    flex: 1,
  },
});
