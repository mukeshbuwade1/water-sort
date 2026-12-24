import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { getAuthUserSnapshot } from '@/firebase';
import { getPlayerSnapshot } from '@/player/store';
import { type LinkDetails, type WebsitePage, websiteUrl } from '@/website/links';

/** Where in the game a website link was opened from, saved with what the player sends. */
export type LinkScreen = 'settings' | 'profile' | 'game';

/** The signed-in Firebase uid (the player ID the website shows), or null. */
function playerId(): string | null {
  const auth = getAuthUserSnapshot();
  return auth.status === 'signedIn' ? auth.uid : null;
}

function deviceLocale(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return null;
  }
}

/**
 * What the feedback and bug pages save with a report, so it can be acted on: the app version, the
 * phone, its locale, the player's level and ID, and the screen the link came from.
 */
function reportDetails(screen: LinkScreen): LinkDetails {
  return {
    pid: playerId(),
    appVersion: Constants.expoConfig?.version ?? null,
    os: Platform.OS,
    osVersion: Device.osVersion ?? String(Platform.Version),
    device: Device.modelName,
    locale: deviceLocale(),
    level: getPlayerSnapshot().currentLevel,
    screen,
  };
}

function detailsFor(page: WebsitePage, screen: LinkScreen): LinkDetails {
  if (page === 'feedback' || page === 'report-bug') {
    return reportDetails(screen);
  }
  // The delete page fills in a guest's player ID, which the game never shows.
  return page === 'delete-account' ? { pid: playerId(), screen } : {};
}

/**
 * Opens a website page in an in-app browser tab, with the details that page saves. Resolves false
 * when the browser could not open; it never rejects.
 */
export async function openWebsitePage(page: WebsitePage, screen: LinkScreen): Promise<boolean> {
  try {
    await WebBrowser.openBrowserAsync(websiteUrl(page, detailsFor(page, screen)));
    return true;
  } catch {
    return false;
  }
}
