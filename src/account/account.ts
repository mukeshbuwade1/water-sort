import { Platform } from 'react-native';

import { createAccountController } from '@/account/account-controller';
import { type AccountFirebase } from '@/account/account-core';
import { parseWebClientId } from '@/account/config';
import { readGoogleWebClientId } from '@/account/env';
import { loadGoogleSignIn } from '@/account/load-google-sign-in';
import { type AccountPlacement, type AccountState } from '@/account/types';
import { deleteWebsiteData } from '@/account/website-data';
import { logEvent } from '@/analytics/analytics';
import {
  deleteCloudSaveDocument,
  flushCloudSave,
  holdCloudSave,
  releaseCloudSave,
} from '@/cloud-save';
import {
  checkCurrentUser,
  deleteCurrentUser,
  describeCurrentUser,
  getAuthUserSnapshot,
  getFirebaseServices,
  linkGoogle,
  reauthenticateGoogle,
  signOutCurrentUser,
  subscribeAuthUser,
  subscribeIdToken,
} from '@/firebase';
import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';
import { reportWarning } from '@/monitoring';
import { getNativeFirebase } from '@/native-firebase';
import { getCanSavePlayer, resetPlayerData, subscribePlayer } from '@/player/store';

/** The Firebase Auth calls, bound to the app's Auth; null while Firebase is off. */
function getAccountFirebase(): AccountFirebase | null {
  const services = getFirebaseServices();
  if (services === null) {
    return null;
  }
  const { auth } = services;
  return {
    describeCurrentUser: () => describeCurrentUser(auth),
    subscribeIdToken: (listener) => subscribeIdToken(auth, listener),
    linkGoogle: (idToken) => linkGoogle(auth, idToken),
    reauthenticateGoogle: (idToken) => reauthenticateGoogle(auth, idToken),
    deleteCurrentUser: () => deleteCurrentUser(auth),
    checkCurrentUser: () => checkCurrentUser(auth),
    signOut: () => signOutCurrentUser(auth),
  };
}

/**
 * Deletes everything the account has in Firestore: what the website stored for it (reports,
 * screenshots, the rate-limit stamp), then its saved game. Rejects with `unavailable` when Firebase
 * is off for the session.
 */
async function deleteCloudData(uid: string): Promise<void> {
  const services = getFirebaseServices();
  if (services !== null) {
    await deleteWebsiteData(services.db, uid);
  }
  await deleteCloudSaveDocument(uid);
}

/**
 * The app's one account controller. Creating it calls nothing native and starts no async work:
 * the native module is looked up, and Firebase read, only when `startAccount()` runs.
 */
const controller = createAccountController({
  platformOS: Platform.OS,
  loadNative: loadGoogleSignIn,
  webClientId: parseWebClientId(readGoogleWebClientId()),
  hasNativeFirebase: () => getNativeFirebase() !== null,
  getFirebase: getAccountFirebase,
  getAuthUser: getAuthUserSnapshot,
  subscribeAuthUser,
  canSavePlayer: getCanSavePlayer,
  subscribePlayer,
  flushCloudSave,
  holdCloudSave,
  releaseCloudSave,
  deleteCloudData,
  resetPlayerData,
  logEvent,
  announce: announceAfterCurrentSpeech,
  warn: reportWarning,
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) => clearTimeout(handle),
});

/**
 * Starts the account state, once player data has loaded and after guest sign-in and cloud save
 * have started. Safe to call more than once; it returns at once and never throws.
 */
export function startAccount(): void {
  controller.start();
}

/**
 * Links this guest's progress to a Google account (or switches to the account's user and merges).
 * Returns false, doing nothing, unless sign-in is available for a guest and nothing is busy.
 */
export function signInWithGoogle(placement: AccountPlacement): boolean {
  return controller.signInWithGoogle(placement);
}

/**
 * Signs out of the Google account once the latest progress is saved there; this phone then starts
 * over as a fresh guest. False, doing nothing, unless a Google account is signed in and idle.
 */
export function signOutAccount(): boolean {
  return controller.signOut();
}

/** Deletes the Google account and its saved progress, then starts over as a fresh guest. */
export function deleteAccount(): boolean {
  return controller.deleteAccount();
}

/** Clears the account notice; does nothing while an account action is busy. */
export function clearAccountNotice(): void {
  controller.clearNotice();
}

export function getAccountState(): AccountState {
  return controller.getState();
}

export function subscribeAccount(listener: () => void): () => void {
  return controller.subscribe(listener);
}
