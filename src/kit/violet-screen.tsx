import { type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { ScreenBackground } from '@/components/ui/screen-background';

type VioletScreenProps = {
  /** Lets the content scroll when it is taller than the screen. */
  scroll?: boolean;
  /** The screen sits above a tab bar, which pads the bottom itself. */
  inTabs?: boolean;
  children: ReactNode;
};

const ALL_EDGES: Edge[] = ['top', 'left', 'right', 'bottom'];
const TAB_EDGES: Edge[] = ['top', 'left', 'right'];

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    fill: { flex: 1 },
    content: { flexGrow: 1, padding: t.space.lg, gap: t.space.lg },
  });

/**
 * The kit's Screen on Water Sort's violet gradient, the board's background, instead of the kit's
 * plain canvas, so every screen looks like the game's world. The app's kit theme is always dark
 * (`KitProviders`), whose cards and text suit the violet. The kit's theme can't take another canvas colour yet; once it can,
 * this can become the kit's Screen.
 */
export function VioletScreen({ scroll = false, inTabs = false, children }: VioletScreenProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <ScreenBackground>
      <SafeAreaView style={styles.fill} edges={inTabs ? TAB_EDGES : ALL_EDGES}>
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
      </SafeAreaView>
    </ScreenBackground>
  );
}
