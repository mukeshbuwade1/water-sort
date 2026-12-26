import { type RewardedAvailability } from '@/ads';

/**
 * Add Bottle is paid with a rewarded ad. A player is never stuck because the ad network had no ad:
 * then the bottle is free. A player whose phone can't reach ads (offline, an ad blocker, a private
 * DNS) gets no bottle, and is told why and how to fix it.
 */

/**
 * What an Add Bottle press does with the rewarded ad as it is now: show it (`watch`), add the
 * bottle without an ad because this build has no rewarded ads (`free`), open the ad panel to get an
 * ad (`ask`), or nothing while an ad is on screen (`none`). A remembered "no ad" is not trusted
 * here: the panel asks the ad network again first.
 */
export type AddBottlePress = 'watch' | 'free' | 'ask' | 'none';

export function addBottlePress(availability: RewardedAvailability): AddBottlePress {
  switch (availability) {
    case 'ready':
      return 'watch';
    case 'off':
      return 'free';
    case 'showing':
      return 'none';
    case 'loading':
    case 'idle':
    case 'noFill':
    case 'unreachable':
      return 'ask';
  }
}

/**
 * What the open ad panel does as the rewarded ad's availability changes: keep loading (`wait`),
 * offer the loaded ad (`offer`), check the internet before a free bottle (`checkInternet`, since
 * an offline phone can also get "no ad"), add the bottle free (`free`), say that ads can't load
 * (`blocked`), or close because an ad is on screen (`close`).
 */
export type AddBottlePanelStep = 'wait' | 'offer' | 'checkInternet' | 'free' | 'blocked' | 'close';

export function addBottlePanelStep(availability: RewardedAvailability): AddBottlePanelStep {
  switch (availability) {
    case 'loading':
    case 'idle':
      return 'wait';
    case 'ready':
      return 'offer';
    case 'noFill':
      return 'checkInternet';
    case 'off':
      return 'free';
    case 'unreachable':
      return 'blocked';
    case 'showing':
      return 'close';
  }
}

/** Why the panel stopped waiting for an ad, until Try again: ads can't load, or no internet. */
export type AddBottleAdNote = 'blocked' | 'offline';

/** What the ad panel shows: loading, the loaded ad, ads can't load, or no internet. */
export type AddBottleAdPanelMode = 'loading' | 'ready' | AddBottleAdNote;

export function addBottleAdPanelMode(
  note: AddBottleAdNote | null,
  availability: RewardedAvailability,
): AddBottleAdPanelMode {
  if (note !== null) {
    return note;
  }
  return availability === 'ready' ? 'ready' : 'loading';
}

/** The ad panel's title and text for each mode. */
export const ADD_BOTTLE_AD_PANEL_TEXT: Readonly<
  Record<AddBottleAdPanelMode, { title: string; message: string }>
> = {
  loading: { title: 'Getting an ad', message: 'Loading a short ad for your extra bottle.' },
  ready: { title: 'Ad ready', message: 'Watch a short ad to add an empty bottle.' },
  blocked: {
    title: "Can't load an ad",
    message:
      'Add Bottle needs an ad, and none could load. Check your connection and turn off any ad blocker or private DNS, then try again.',
  },
  offline: {
    title: "You're offline",
    message: 'Add Bottle needs an ad, and ads need the internet. Connect, then try again.',
  },
};

/** Read out when the bottle was added free because the ad network had no ad. */
export const FREE_BOTTLE_ANNOUNCEMENT = 'No ad was available, so the bottle is free.';
