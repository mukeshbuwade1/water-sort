import { Linking } from 'react-native';

import { logEvent } from '@/analytics/analytics';
import { type AccountPlacementParam } from '@/analytics/events';
import { ANDROID_PACKAGE_NAME } from '@/constants/shop';

/** The Play Store app's listing page for the game. */
export const PLAY_STORE_MARKET_URL = `market://details?id=${ANDROID_PACKAGE_NAME}`;
/** The same listing on the web, for a phone without the Play Store app. */
export const PLAY_STORE_WEB_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE_NAME}`;

async function tryOpen(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the game's Play Store listing: the Play Store app, or else the web listing. Resolves true,
 * logging `play_store_opened`, when either opened; false otherwise. It never rejects, and does not
 * ask `canOpenURL` first (that would need a `<queries>` entry in the manifest).
 */
export async function openPlayStoreListing(placement: AccountPlacementParam): Promise<boolean> {
  const isOpened = (await tryOpen(PLAY_STORE_MARKET_URL)) || (await tryOpen(PLAY_STORE_WEB_URL));
  if (isOpened) {
    logEvent('play_store_opened', { placement });
  }
  return isOpened;
}
