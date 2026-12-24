import {
  deleteDoc,
  doc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore';

import { copyPrompts } from '@/player/prompts';
import { copyRewards } from '@/player/rewards';
import { type PlayerData } from '@/player/types';

/** Each guest's player document lives at `users/{uid}`; see `firestore.rules`. */
export const USERS_COLLECTION = 'users';

/**
 * The raw cloud document, read from the server and never from the cache, so a merge never uses a
 * stale copy. Resolves to null when the document does not exist. The data is untrusted; see
 * `readCloudPlayerData`.
 */
export async function readCloudDocument(db: Firestore, uid: string): Promise<unknown> {
  const snapshot = await getDocFromServer(doc(db, USERS_COLLECTION, uid));
  return snapshot.exists() ? snapshot.data() : null;
}

/**
 * Writes the whole document: exactly the 15 player fields, copied one by one (and `prompts` and
 * `rewards` key by key) so nothing else on `data` is sent, plus a server timestamp. The rules require this exact
 * shape. The promise does not settle while offline, because the SDK queues the write until the
 * connection returns.
 */
export function writeCloudDocument(db: Firestore, uid: string, data: PlayerData): Promise<void> {
  return setDoc(doc(db, USERS_COLLECTION, uid), {
    schemaVersion: data.schemaVersion,
    displayName: data.displayName,
    coins: data.coins,
    currentLevel: data.currentLevel,
    bestStars: data.bestStars,
    lives: data.lives,
    livesUpdatedAt: data.livesUpdatedAt,
    settings: data.settings,
    noAds: data.noAds,
    piggyCoins: data.piggyCoins,
    prompts: copyPrompts(data.prompts),
    rewards: copyRewards(data.rewards),
    freeUndosUsed: data.freeUndosUsed,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    serverUpdatedAt: serverTimestamp(),
  });
}

/**
 * Deletes `users/{uid}`, for account deletion. The rules let only the owner delete it, so it must
 * run before the Auth user is deleted. Like a write, it does not settle while offline.
 */
export function deleteCloudDocument(db: Firestore, uid: string): Promise<void> {
  return deleteDoc(doc(db, USERS_COLLECTION, uid));
}
