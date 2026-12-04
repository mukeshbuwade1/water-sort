import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AccountNote } from '@/components/account/account-note';
import { GameText } from '@/components/ui/game-text';
import { Layout, Spacing } from '@/constants/theme';
import { type LinkScreen, openWebsitePage, type WebsitePage } from '@/website';

type WebsiteLink = { page: WebsitePage; label: string };

const LINKS: readonly WebsiteLink[] = [
  { page: 'feedback', label: 'Feedback' },
  { page: 'report-bug', label: 'Report a bug' },
  { page: 'privacy', label: 'Privacy policy' },
  { page: 'terms', label: 'Terms' },
];

const DELETE_DATA_LINK: WebsiteLink = { page: 'delete-account', label: 'Delete my data' };

/** Shown when the browser could not open the page. */
export const WEBSITE_FAILED_TEXT = "Couldn't open the page. Try again later.";

type WebsiteLinksProps = {
  screen: LinkScreen;
  /** Adds "Delete my data" (the website's deletion request), for guests in Profile. */
  showDeleteData?: boolean;
};

/**
 * Links to the website, opened in an in-app browser tab: feedback, bug reports, the privacy policy
 * and the terms (Google Play requires the privacy policy inside the app), plus a guest's deletion
 * request. They wrap onto more lines on narrow screens, and each has a 44-point touch target.
 */
export function WebsiteLinks({ screen, showDeleteData = false }: WebsiteLinksProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const links = showDeleteData ? [...LINKS, DELETE_DATA_LINK] : LINKS;

  function open(page: WebsitePage) {
    setHasFailed(false);
    // openWebsitePage never rejects; the catch only satisfies the promise rules.
    openWebsitePage(page, screen)
      .then((isOpened) => {
        setHasFailed(!isOpened);
        return undefined;
      })
      .catch(() => undefined);
  }

  return (
    <View style={styles.block}>
      <View style={styles.row}>
        {links.map((link) => (
          <Pressable
            key={link.page}
            accessibilityRole="link"
            accessibilityLabel={link.label}
            accessibilityHint="Opens in the browser"
            onPress={() => open(link.page)}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
            <GameText variant="label" tone="dark" style={styles.linkText}>
              {link.label}
            </GameText>
          </Pressable>
        ))}
      </View>
      {hasFailed ? <AccountNote text={WEBSITE_FAILED_TEXT} announce /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    alignSelf: 'stretch',
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: Spacing.three,
  },
  link: {
    minHeight: Layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  pressed: {
    opacity: 0.6,
  },
  linkText: {
    textDecorationLine: 'underline',
  },
});
