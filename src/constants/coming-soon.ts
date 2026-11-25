/** Home features that are not built yet; each opens a "coming soon" panel. */
export type ComingSoonFeature = 'profile' | 'settings' | 'coins' | 'noAds' | 'piggy' | 'play';

export const COMING_SOON: Record<ComingSoonFeature, { title: string; message: string }> = {
  profile: { title: 'PROFILE', message: 'Player profiles are coming soon!' },
  settings: { title: 'SETTINGS', message: 'Settings are coming soon!' },
  coins: { title: 'COIN SHOP', message: 'The coin shop is coming soon!' },
  noAds: { title: 'NO ADS', message: 'Removing ads is coming soon!' },
  piggy: { title: 'PIGGY BANK', message: 'The piggy bank is coming soon!' },
  play: { title: 'PLAY', message: 'Puzzle levels are coming soon!' },
};
