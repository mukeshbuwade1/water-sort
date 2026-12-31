import {
  deleteCloudDocument,
  readCloudDocument,
  writeCloudDocument,
} from '@/cloud-save/cloud-document';
import { createCloudSyncController, type CloudSyncDeps } from '@/cloud-save/sync-controller';
import { type CloudReleaseOptions } from '@/cloud-save/types';
import {
  getAuthUserSnapshot,
  getFirebaseServices,
  subscribeAuthUser,
  type FirebaseServices,
} from '@/firebase';
import { reportWarning } from '@/monitoring';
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
    warn: reportWarning,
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

/**
 * Stops every cloud read and write until `releaseCloudSave()`: pending timers and a read in flight
 * are cancelled, and local changes start nothing. Auth changes are still tracked. Sign-out and
 * account deletion hold cloud save so the reset document never reaches the old account. Does
 * nothing when already held, or when cloud save is idle or off. Never throws.
 */
export function holdCloudSave(): void {
  controller.hold();
}

/**
 * Ends a hold. For a uid already synced it writes what changed (with `rewrite: true`, the whole
 * document once even when unchanged); for a new uid the initial read starts as usual. Does nothing
 * when not held, or when cloud save is idle or off. Never throws.
 */
export function releaseCloudSave(options?: CloudReleaseOptions): void {
  controller.release(options);
}

/**
 * Sends the current document to the signed-in uid's cloud copy at once, even when unchanged; with
 * a write already in flight, once that write settles (and only if the content changed). Resolves
 * true only when cloud save is live, not held, and the server acknowledges the write
 * within `CLOUD_FLUSH_TIMEOUT_MS`; false otherwise. Never rejects.
 */
export function flushCloudSave(): Promise<boolean> {
  return controller.flush();
}

/**
 * Deletes `users/{uid}` (account deletion). Rejects with an error whose `code` is `unavailable`
 * when Firebase is off for the session.
 */
export function deleteCloudSaveDocument(uid: string): Promise<void> {
  const services = getFirebaseServices();
  if (services === null) {
    return Promise.reject(Object.assign(new Error('Firebase is off'), { code: 'unavailable' }));
  }
  return deleteCloudDocument(services.db, uid);
}
