import { type AuthUserState } from '@/firebase/auth-types';
import { type PlayerData } from '@/player/types';

/** The sync controller's types; see `@/cloud-save/sync-controller`. */

export type CloudSyncDeps = {
  getAuthUser(): AuthUserState;
  subscribeAuthUser(listener: () => void): () => void;
  /** False when this session does not save the local document; cloud save then stays off. */
  canSaveLocally(): boolean;
  getLocal(): PlayerData;
  subscribeLocal(listener: () => void): () => void;
  /** Like `updatePlayer`: commits the recipe's result, or returns false when it returns `current`. */
  updateLocal(recipe: (current: PlayerData, now: number) => PlayerData): boolean;
  /** Resolves to the raw cloud document, or null when it does not exist. */
  readCloud(uid: string): Promise<unknown>;
  writeCloud(uid: string, data: PlayerData): Promise<void>;
  isAppActive(): boolean;
  subscribeAppActive(listener: (isActive: boolean) => void): () => void;
  now(): number;
  warn(message: string, detail: string): void;
};

/**
 * - `idle`: not started.
 * - `off`: off for the session (Firebase or local saving off, a permanent error, or stopped).
 * - `waiting`: not signed in, or waiting to retry the initial read.
 * - `reading`: the initial read is in flight.
 * - `live`: synced; local changes are written to the cloud.
 * - `blocked`: the cloud copy comes from a newer schema, so sync is paused for the session.
 */
export type CloudSyncStatus = 'idle' | 'off' | 'waiting' | 'reading' | 'live' | 'blocked';

export type CloudReleaseOptions = {
  /** For an already synced uid, write the whole document once even when unchanged. */
  rewrite?: boolean;
  /**
   * A Google sign-in just switched this phone's guest to an existing account: the next cloud read
   * for the new uid merges by the account-switch rule (M9).
   */
  accountSwitch?: boolean;
};

export type CloudSyncController = {
  start(): void;
  stop(): void;
  getStatus(): CloudSyncStatus;
  /** Stops every cloud read and write until `release`; see `holdCloudSave`. */
  hold(): void;
  release(options?: CloudReleaseOptions): void;
  /** Writes the current document now; true once the server acknowledges it. Never rejects. */
  flush(): Promise<boolean>;
};
