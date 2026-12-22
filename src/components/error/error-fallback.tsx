import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenBackground } from '@/components/ui/screen-background';
import { ErrorFallbackColors } from '@/constants/theme';
import { ERROR_FALLBACK_TEXT } from '@/game-ui/error-fallback-model';
import { reportError } from '@/native-firebase';

type ErrorFallbackProps = {
  error: unknown;
  /** Tries the screen again. */
  retry: () => void;
};

/**
 * What the player sees when a screen throws while it draws, instead of a blank screen or a closed
 * app: the violet background, a short apology and Try again. It reports the error once, and hides
 * the splash screen, which an error before the first screen would otherwise leave covering it.
 * Drawn with plain React Native and the game's colours only: it renders in place of the root
 * layout, so the kit's theme and the fonts may not be there.
 */
export function ErrorFallback({ error, retry }: ErrorFallbackProps) {
  useEffect(() => {
    reportError(error);
    SplashScreen.hide();
  }, [error]);

  return (
    <ScreenBackground>
      <View style={styles.centre}>
        <Text accessibilityRole="header" style={styles.title}>
          {ERROR_FALLBACK_TEXT.title}
        </Text>
        <Text style={styles.body}>{ERROR_FALLBACK_TEXT.body}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ERROR_FALLBACK_TEXT.retry}
          onPress={retry}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonLabel}>{ERROR_FALLBACK_TEXT.retry}</Text>
        </Pressable>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  title: { color: ErrorFallbackColors.text, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: {
    color: ErrorFallbackColors.textMuted,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  button: {
    minHeight: 52,
    minWidth: 180,
    marginTop: 8,
    paddingHorizontal: 32,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ErrorFallbackColors.button,
    borderBottomWidth: 4,
    borderBottomColor: ErrorFallbackColors.buttonEdge,
  },
  pressed: { opacity: 0.8 },
  buttonLabel: { color: ErrorFallbackColors.buttonLabel, fontSize: 18, fontWeight: '700' },
});
