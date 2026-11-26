/** Features that are not built yet; each opens a "coming soon" panel. */
export type ComingSoonFeature = 'profile' | 'noAds' | 'piggy';

export const COMING_SOON: Record<ComingSoonFeature, { title: string; message: string }> = {
  profile: { title: 'PROFILE', message: 'Player profiles are coming soon!' },
  noAds: { title: 'NO ADS', message: 'Removing ads is coming soon!' },
  piggy: { title: 'PIGGY BANK', message: 'The piggy bank is coming soon!' },
};
