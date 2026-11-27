/** Features that are not built yet; each opens a "coming soon" panel. */
export type ComingSoonFeature = 'noAds';

export const COMING_SOON: Record<ComingSoonFeature, { title: string; message: string }> = {
  noAds: { title: 'NO ADS', message: 'Removing ads is coming soon!' },
};
