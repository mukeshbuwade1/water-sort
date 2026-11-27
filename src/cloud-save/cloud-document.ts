import { doc, getDocFromServer, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore';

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
 * Writes the whole document: exactly the 12 player fields, copied one by one so nothing else on
 * `data` is sent, plus a server timestamp. The rules require this exact shape. The promise does not
 * settle while offline, because the SDK queues the write until the connection returns.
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
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    serverUpdatedAt: serverTimestamp(),
  });
}
