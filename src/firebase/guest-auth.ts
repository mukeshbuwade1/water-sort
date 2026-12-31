import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';

import { type AuthUserState } from '@/firebase/auth-types';
import { createGuestAuthController, type GuestAuthDeps } from '@/firebase/guest-auth-controller';
import { getFirebaseServices, type FirebaseServices } from '@/firebase/services';
import { reportWarning } from '@/monitoring';
import { getIsAppActive, subscribeAppActive } from '@/utils/app-active';

function createDeps(services: FirebaseServices): GuestAuthDeps {
  return {
    subscribeUser: (listener) =>
      onAuthStateChanged(services.auth, (user) => listener(user ? user.uid : null)),
    signIn: async () => {
      const credential = await signInAnonymously(services.auth);
      return credential.user.uid;
    },
    // The launch-time `unknown` counts as active, so the first sign-in never waits for an event.
    isAppActive: getIsAppActive,
    subscribeAppActive,
    now: () => Date.now(),
    warn: reportWarning,
  };
}

/** The app's one guest sign-in controller. Creating it calls no Firebase code. */
const controller = createGuestAuthController(() => {
  const services = getFirebaseServices();
  return services === null ? null : createDeps(services);
});

/**
 * Starts guest sign-in in the background: connects Firebase on the first call, then restores the
 * saved guest or signs in a new one. Safe to call more than once; it returns at once and never
 * throws, and nothing waits on it.
 */
export function startGuestAuth(): void {
  controller.start();
}

/** The current auth status and uid; the same object until either changes. */
export function getAuthUserSnapshot(): AuthUserState {
  return controller.getSnapshot();
}

/** Calls `listener` after every status or uid change, including changes after a later start. */
export function subscribeAuthUser(listener: () => void): () => void {
  return controller.subscribe(listener);
}
