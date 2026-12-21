import { IconButton, Popup, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

type KitPopupProps = {
  visible: boolean;
  title: string;
  /** The close button, Android back and Escape on web. */
  onClose: () => void;
  children: ReactNode;
};

/** The most of the window the content takes before it scrolls, leaving room for the title. */
const MAX_CONTENT_HEIGHT = 0.7;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    header: {
      alignSelf: 'stretch',
      minHeight: t.size.touchTarget,
      justifyContent: 'center',
      // Keeps a centred title clear of the close button.
      paddingHorizontal: t.size.touchTarget,
    },
    close: { position: 'absolute', top: 0, right: -t.space.sm },
    scroll: { alignSelf: 'stretch', flexGrow: 0 },
    // The kit Popup's card.
    card: {
      width: '100%',
      maxWidth: 360,
      borderRadius: t.radius.card + 4,
      backgroundColor: t.colors.surface,
      padding: t.space.xl,
      gap: t.space.lg,
      alignItems: 'center',
    },
    content: { gap: t.space.lg },
  });

type PopupBodyProps = Omit<KitPopupProps, 'visible'>;

/** The title with its close button, and the content, which scrolls when taller than the window. */
function PopupBody({ title, onClose, children }: PopupBodyProps) {
  const styles = useThemedStyles(makeStyles);
  const { height } = useWindowDimensions();

  return (
    <>
      <View style={styles.header}>
        <Text variant="title" align="center" heading>
          {title}
        </Text>
        <View style={styles.close}>
          <IconButton icon="close" label="Close" variant="plain" onPress={onClose} />
        </View>
      </View>
      <ScrollView
        style={[styles.scroll, { maxHeight: height * MAX_CONTENT_HEIGHT }]}
        contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
    </>
  );
}

/**
 * The kit's Popup with a title and a close button, for Water Sort's panels: the dimmed screen, the
 * card that grows in, and content that scrolls when it is taller than the window. Tapping the dimmed
 * screen does nothing. Move it into the kit if another game needs a titled popup.
 */
export function KitPopup({ visible, title, onClose, children }: KitPopupProps) {
  return (
    <Popup visible={visible} onRequestClose={onClose}>
      <PopupBody title={title} onClose={onClose}>
        {children}
      </PopupBody>
    </Popup>
  );
}

/**
 * The same titled card without its Modal and backdrop, for a host that brings its own, such as the
 * game screen's outcome layer. It looks like the kit Popup's card.
 */
export function KitPanel({ title, onClose, children }: PopupBodyProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View accessibilityViewIsModal style={styles.card}>
      <PopupBody title={title} onClose={onClose}>
        {children}
      </PopupBody>
    </View>
  );
}
