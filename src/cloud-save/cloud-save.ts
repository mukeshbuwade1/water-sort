import { readCloudDocument, writeCloudDocument } from '@/cloud-save/cloud-document';
import { createCloudSyncController, type CloudSyncDeps } from '@/cloud-save/sync-controller';
import {
  getAuthUserSnapshot,
  getFirebaseServices,
  subscribeAuthUser,
  type FirebaseServices,
} from '@/firebase';
import { getCanSavePlayer, getPlayerSnapshot, subscribePlayer, updatePlayer } from '@/player/store';
import { getIsAppActive, subscribeAppActive } from '@/utils/app-active';

function createDeps(services: FirebaseServices): CloudSyncDeps {
  return {
    getAuthUser: getAuthUserSnapshot,
    subscribeAuthUser,
    canSaveLocally: getCanSavePlayer,
    getLocal: getPlayerSnapshot,
    subscribeLocal: subscribePlayer,
    updateLocal: updatePlayer,
    readCloud: (uid) => readCloudDocument(services.db, uid),
    writeCloud: (uid, data) => writeCloudDocument(services.db, uid, data),
    // The launch-time `unknown` counts as active, as for guest sign-in.
    isAppActive: getIsAppActive,
    subscribeAppActive,
    now: () => Date.now(),
    warn: (message, detail) => console.warn(message, detail),
  };
}

/** The app's one cloud save controller. Creating it calls no Firebase code. */
const controller = createCloudSyncController(() => {
  const services = getFirebaseServices();
  return services === null ? null : createDeps(services);
});

/**
 * Starts cloud save in the background, once player data has loaded: once the guest is signed in,
 * it merges the cloud copy into the local document, then keeps the cloud copy up to date. Safe to
 * call more than once; it returns at once and never throws, and nothing waits on it.
 */
export function startCloudSave(): void {
  controller.start();
}
