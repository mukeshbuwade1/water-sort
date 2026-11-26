import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export type HapticKind = 'select' | 'pour' | 'invalid' | 'complete';

/** Android uses the system haptics engine, which needs no `VIBRATE` permission. */
const ANDROID_HAPTICS: Record<HapticKind, Haptics.AndroidHaptics> = {
  select: Haptics.AndroidHaptics.Clock_Tick,
  pour: Haptics.AndroidHaptics.Context_Click,
  invalid: Haptics.AndroidHaptics.Reject,
  complete: Haptics.AndroidHaptics.Confirm,
};

/** iOS haptics; on web, `expo-haptics` uses the Vibration API where the browser supports it. */
function playDefault(kind: HapticKind): Promise<void> {
  switch (kind) {
    case 'select':
      return Haptics.selectionAsync();
    case 'pour':
      return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    case 'invalid':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    case 'complete':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
}

/**
 * Plays one board haptic, fire and forget. Failures (no haptics hardware, iOS Low Power Mode, a
 * browser without vibration) are ignored silently. Callers check the Vibration setting first.
 */
export function playHaptic(kind: HapticKind): void {
  const played =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(ANDROID_HAPTICS[kind])
      : playDefault(kind);
  played.catch(() => undefined);
}
