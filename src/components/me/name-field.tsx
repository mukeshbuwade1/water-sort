import { Text, useTheme, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { type RefObject, useEffect, useEffectEvent, useRef } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';

import { DISPLAY_NAME_HINT, DISPLAY_NAME_INPUT_MAX_LENGTH } from '@/game-ui/profile-model';
import { useMountValue } from '@/hooks/use-mount-value';

type NameFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  /**
   * The keyboard's Done (Enter on web), with the field's text as it was then. Fast typing can press
   * Done before `value` has the last letter, so save this text, not `value`.
   */
  onSubmit: (text: string) => void;
  /** Shown under the field in place of the hint, and turns its border red. */
  error: string | null;
};

/** Long enough for iOS to finish focusing the new field and placing its caret. */
const SELECT_DELAY_MS = 100;

/*
 * The kit's TextField can't yet focus itself, select its text or submit from the keyboard, which
 * this field needs, so it is drawn here with the kit's colours and type. Move it into the kit when
 * TextField takes those props.
 */
const makeStyles = (t: Theme) =>
  StyleSheet.create({
    field: { alignSelf: 'stretch', gap: t.space.xs },
    input: {
      minHeight: t.size.button,
      borderRadius: t.radius.button,
      borderWidth: 2,
      borderColor: t.colors.accent,
      backgroundColor: t.colors.surface,
      paddingHorizontal: t.space.md,
      color: t.colors.text,
      fontFamily: t.fonts.regular,
      fontSize: t.type.body.fontSize,
    },
    invalid: { borderColor: t.colors.danger },
  });

/**
 * iOS places the caret after the text once an auto-focused field has mounted, which undoes
 * `selectTextOnFocus`. So on native platforms, unless the player has already typed, the stored name
 * is selected again just after mounting, and typing replaces it. On web, react-native-web selects
 * it on focus and its input has no `setSelection`.
 */
function useSelectInitialName(inputRef: RefObject<TextInputInstance | null>, value: string) {
  const initialName = useMountValue(() => value);
  const selectInitialName = useEffectEvent(() => {
    if (value === initialName) {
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

/**
 * The display-name field: focused with the name selected, then the hint or the error under it.
 * Typing is never filtered or rewritten; the name is checked only on Save. Autofill and suggestions
 * are off, so the system does not offer the player's real name or contacts.
 */
export function NameField({ value, onChangeText, onSubmit, error }: NameFieldProps) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const inputRef = useRef<TextInputInstance>(null);
  useSelectInitialName(inputRef, value);

  return (
    <View style={styles.field}>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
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
        onSubmitEditing={(event) => onSubmit(event.nativeEvent.text)}
        maxLength={DISPLAY_NAME_INPUT_MAX_LENGTH}
        maxFontSizeMultiplier={theme.maxFontScale}
        placeholder="Enter a name"
        placeholderTextColor={theme.colors.textMuted}
        selectionColor={theme.colors.accent}
        cursorColor={theme.colors.accent}
        keyboardAppearance={theme.scheme}
        style={[styles.input, error === null ? null : styles.invalid]}
      />
      {/* The field's accessibility hint already says the hint, so it is hidden here. */}
      {error === null ? (
        <View aria-hidden>
          <Text variant="caption" tone="muted">
            {DISPLAY_NAME_HINT}
          </Text>
        </View>
      ) : (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
