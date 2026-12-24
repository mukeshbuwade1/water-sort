import { type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { type Edge, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenBackground } from '@/components/ui/screen-background';

type VioletScreenProps = {
  /** Lets the content scroll when it is taller than the screen. */
  scroll?: boolean;
  /**
   * Pinned under the content, outside the scroll, so it always shows however short the screen is
   * (such as Home's Play above the banner).
   */
  footer?: ReactNode;
  children: ReactNode;
};

/**
 * The bottom edge is left out: the native view measures it from the window and would pad for the
 * navigation bar even above the banner slot, which already pads for it. The bottom comes from the
 * inset context instead, which the banner slot sets to 0.
 */
const TOP_AND_SIDES: Edge[] = ['top', 'left', 'right'];

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    fill: { flex: 1 },
    content: { flexGrow: 1, padding: t.space.lg, gap: t.space.lg },
    footer: { paddingHorizontal: t.space.lg, paddingBottom: t.space.lg },
  });

/**
 * The kit's Screen on Water Sort's violet gradient, the board's background, instead of the kit's
 * plain canvas, so every screen looks like the game's world. The app's kit theme is always dark
 * (`KitProviders`), whose cards and text suit the violet. The kit's theme can't take another canvas colour yet; once it can,
 * this can become the kit's Screen.
 */
export function VioletScreen({ scroll = false, footer, children }: VioletScreenProps) {
  const styles = useThemedStyles(makeStyles);
  const { bottom } = useSafeAreaInsets();

  return (
    <ScreenBackground>
      <SafeAreaView style={[styles.fill, { paddingBottom: bottom }]} edges={TOP_AND_SIDES}>
        {scroll ? (
          <KeyboardAvoidingView
            style={styles.fill}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag">
              {children}
            </ScrollView>
          </KeyboardAvoidingView>
        ) : (
          <View style={styles.content}>{children}</View>
        )}
        {footer === undefined ? null : <View style={styles.footer}>{footer}</View>}
      </SafeAreaView>
    </ScreenBackground>
  );
}
