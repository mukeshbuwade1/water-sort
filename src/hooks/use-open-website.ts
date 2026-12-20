import { useCallback, useState } from 'react';

import { type LinkScreen, openWebsitePage, type WebsitePage } from '@/website';

/** Shown when the browser could not open the page. */
export const WEBSITE_FAILED_TEXT = "Couldn't open the page. Try again later.";

/**
 * Opens a website page in an in-app browser tab, and says whether the last try failed, so the
 * screen can show `WEBSITE_FAILED_TEXT`. Each new try clears the failure first.
 */
export function useOpenWebsite(screen: LinkScreen): {
  open: (page: WebsitePage) => void;
  hasFailed: boolean;
} {
  const [hasFailed, setHasFailed] = useState(false);

  const open = useCallback(
    (page: WebsitePage) => {
      setHasFailed(false);
      // openWebsitePage never rejects; the catch only satisfies the promise rules.
      openWebsitePage(page, screen)
        .then((isOpened) => {
          setHasFailed(!isOpened);
          return undefined;
        })
        .catch(() => undefined);
    },
    [screen],
  );

  return { open, hasFailed };
}
