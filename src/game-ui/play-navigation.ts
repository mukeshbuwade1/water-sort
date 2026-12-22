import type { ImperativeRouter } from 'expo-router';

import { MAX_LEVEL } from '@/utils/level';

/**
 * The navigation methods the play screen uses, taken from the router `useRouter()` returns in the
 * calling component (never the global `router`, which Android activity recreation leaves unbound).
 */
export type PlayRouter = Pick<ImperativeRouter, 'dismissTo' | 'push' | 'setParams'>;

/** Goes back to the Home tab, removing this screen from history instead of stacking a new Home. */
export function goHome(router: PlayRouter): void {
  router.dismissTo('/');
}

/** Opens the Shop over the level, which stays mounted underneath; Back returns to it. */
export function openCoinShop(router: PlayRouter): void {
  router.push('/coin-shop');
}

/**
 * Opens the next level on the same game screen, by changing its level, so history stays
 * `[(tabs), play]` and back goes Home. Replacing the screen instead would play Android's screen
 * change, drawing both levels over each other. The last level goes Home instead.
 */
export function continueAfter(router: PlayRouter, level: number): void {
  if (level >= MAX_LEVEL) {
    goHome(router);
    return;
  }
  router.setParams<'/play/[level]'>({ level: String(level + 1) });
}
