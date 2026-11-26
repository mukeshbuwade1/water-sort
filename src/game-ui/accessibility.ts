import { AccessibilityInfo, Platform, type ViewInstance } from 'react-native';

/**
 * Screen-reader helpers that work on every platform. react-native-web implements neither
 * `sendAccessibilityEvent` nor `announceForAccessibilityWithOptions`, so each call is split by
 * platform.
 */

/** Moves screen-reader focus (and, on web, keyboard focus) to `target`. Null does nothing. */
export function moveAccessibilityFocus(target: ViewInstance | null): void {
  if (target === null) {
    return;
  }
  if (Platform.OS === 'web') {
    target.focus();
    return;
  }
  AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}

/**
 * Announces `text` without cutting off what the screen reader is saying, such as the label of a
 * button that just received focus. Only iOS can queue; elsewhere it is a plain announcement.
 */
export function announceAfterCurrentSpeech(text: string): void {
  if (Platform.OS === 'ios') {
    AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
    return;
  }
  AccessibilityInfo.announceForAccessibility(text);
}
