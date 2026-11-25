import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { EmptyStateCard } from '@/components/ui/empty-state-card';
import { GameText } from '@/components/ui/game-text';
import { type IconName } from '@/components/ui/round-icon-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { useScreenPadding } from '@/hooks/use-screen-padding';

type PlaceholderTabScreenProps = {
  title: string;
  icon: IconName;
  message: string;
};

const TITLE_MIN_FONT_SCALE = 0.6;

/**
 * A tab whose content is not built yet: a large screen title over a centred "COMING SOON" card.
 * The tab bar pads for the bottom safe area, so the column does not.
 */
export function PlaceholderTabScreen({ title, icon, message }: PlaceholderTabScreenProps) {
  const { width } = useWindowDimensions();
  const padding = useScreenPadding({ bottomInset: false });

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <GameText
          variant={width >= Layout.compactBreakpoint ? 'title' : 'heading'}
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={TITLE_MIN_FONT_SCALE}
          style={styles.title}>
          {title}
        </GameText>
        <View style={styles.body}>
          <EmptyStateCard icon={icon} title="COMING SOON" message={message} />
        </View>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  title: {
    textAlign: 'center',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
});
