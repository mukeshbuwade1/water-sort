import {
  INITIAL_ACCOUNT_STATE,
  liveAccountFields,
  patchAccountState,
  type StaticAvailability,
} from '@/account/account-state';
import { TIMEOUT_CODE } from '@/account/errors';
import { type AccountState, type GoogleSignInLoad, type NativeGoogleSignIn } from '@/account/types';
import { ACCOUNT_WARNINGS, type AccountWarning, warningDetail } from '@/account/warnings';
import { type logEvent } from '@/analytics/analytics';
import { type CloudReleaseOptions } from '@/cloud-save/types';
import { type AuthUserState } from '@/firebase/auth-types';
import {
  type CurrentUserInfo,
  type GoogleLinkResult,
  type UserPresence,
} from '@/firebase/google-account';

export type TimeoutHandle = ReturnType<typeof setTimeout>;

/** The Firebase Auth calls the account needs, bound to the app's Auth instance. */
export type AccountFirebase = {
  describeCurrentUser(): CurrentUserInfo | null;
  subscribeIdToken(listener: () => void): () => void;
  linkGoogle(idToken: string): Promise<GoogleLinkResult>;
  reauthenticateGoogle(idToken: string): Promise<void>;
  deleteCurrentUser(): Promise<void>;
  /** Asks the server whether the current user still exists. Never rejects. */
  checkCurrentUser(): Promise<UserPresence>;
  signOut(): Promise<void>;
};

/** Everything the account controller uses, injected so it is tested with fakes. */
export type AccountDeps = {
  platformOS: string;
  loadNative: () => GoogleSignInLoad;
  /** The parsed web client ID (`parseWebClientId`), or null. */
  webClientId: string | null;
  /** `getNativeFirebase() !== null`: this build has `google-services.json`. */
  hasNativeFirebase: () => boolean;
  /** The adapter when Firebase services exist, else null. */
  getFirebase: () => AccountFirebase | null;
  getAuthUser: () => AuthUserState;
  subscribeAuthUser: (listener: () => void) => () => void;
  canSavePlayer: () => boolean;
  subscribePlayer: (listener: () => void) => () => void;
  flushCloudSave: () => Promise<boolean>;
  holdCloudSave: () => void;
  releaseCloudSave: (options?: CloudReleaseOptions) => void;
  /**
   * Deletes everything the account has in Firestore: its website reports, screenshots and
   * rate-limit stamp, then its saved game (`users/{uid}`). Only the signed-in owner may.
   */
  deleteCloudData: (uid: string) => Promise<void>;
  resetPlayerData: () => boolean;
  logEvent: typeof logEvent;
  announce: (text: string) => void;
  warn: (message: string, detail: string) => void;
  setTimeout: (callback: () => void, ms: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
};

/** Credential Manager's sheet may stay open while the player picks or adds an account. */
export const GOOGLE_TOKEN_TIMEOUT_MS = 120_000;
export const CLEAR_CREDENTIAL_TIMEOUT_MS = 5_000;
/** Longest ID token accepted from the native module. */
export const MAX_ID_TOKEN_LENGTH = 8192;

const TIMED_OUT: unique symbol = Symbol('timed out');

/** A non-empty string of at most 8192 characters. */
export function isValidIdToken(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_ID_TOKEN_LENGTH;
}

/** An error carrying only a code (as its message too), for the flows' own checks. */
export function codedError(code: string): Error & { code: string } {
  return Object.assign(new Error(code), { code });
}

/** Calls `start` now, turning a synchronous throw into a rejection. */
async function callSafely<T>(start: () => Promise<T>): Promise<T> {
  return start();
}

/**
 * What the controller and its flows share: the state, the session's native module, the flow
 * generation and the once-per-session warnings. Nothing here throws into a caller.
 */
export class AccountCore {
  state: AccountState = INITIAL_ACCOUNT_STATE;
  /** Rows 1 to 4 of Table A, set by `start()`. */
  availability: StaticAvailability | null = null;
  /** Bumped by every flow, so a late continuation of an earlier flow changes nothing. */
  generation = 0;
  private readonly listeners = new Set<() => void>();
  private readonly warned = new Set<AccountWarning>();

  constructor(readonly deps: AccountDeps) {}

  get native(): NativeGoogleSignIn | null {
    return this.availability?.native ?? null;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  isCurrent(generation: number): boolean {
    return generation === this.generation;
  }

  /** Applies `patch` and the live fields; tells listeners only when a value changed. */
  update(patch: Partial<AccountState> = {}): void {
    const next = patchAccountState(this.state, { ...patch, ...this.liveFields() });
    if (next === this.state) {
      return;
    }
    this.state = next;
    for (const listener of [...this.listeners]) {
      try {
        listener();
      } catch {
        // A failing subscriber must not break an account flow.
      }
    }
  }

  /** Ends a flow: not busy any more, with its notice. */
  finish(notice: AccountState['notice']): void {
    this.update({ busy: null, notice });
  }

  /** Rejects with `{ code: 'timeout' }` after `ms`; a later result is ignored. */
  async withTimeout<T>(start: () => Promise<T>, ms: number): Promise<T> {
    let onTimeout: () => void = () => undefined;
    const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
      onTimeout = () => resolve(TIMED_OUT);
    });
    const handle = this.deps.setTimeout(() => onTimeout(), ms);
    try {
      const result = await Promise.race([callSafely(start), timeout]);
      if (result === TIMED_OUT) {
        throw codedError(TIMEOUT_CODE);
      }
      return result;
    } finally {
      this.deps.clearTimeout(handle);
    }
  }

  /** AC-20 step 6: best effort, within 5 s; a failure only warns G4 once. */
  async clearCredentials(): Promise<void> {
    const { native } = this;
    if (native === null) {
      return;
    }
    try {
      await this.withTimeout(() => native.clearCredentialState(), CLEAR_CREDENTIAL_TIMEOUT_MS);
    } catch (error: unknown) {
      this.warnOnce('G4', warningDetail(error));
    }
  }

  /**
   * Releases cloud save once the guest auth controller no longer reports `oldUid`, so the reset
   * document can never be written to the account that was left. That is normally already true when
   * this runs; otherwise it waits for the auth change.
   */
  releaseAfterUidChange(oldUid: string | null, options?: CloudReleaseOptions): void {
    const { deps } = this;
    if (oldUid === null || deps.getAuthUser().uid !== oldUid) {
      deps.releaseCloudSave(options);
      return;
    }
    const unsubscribe = deps.subscribeAuthUser(() => {
      if (deps.getAuthUser().uid !== oldUid) {
        unsubscribe();
        deps.releaseCloudSave(options);
      }
    });
  }

  warnOnce(warning: AccountWarning, detail: string): void {
    if (this.warned.has(warning)) {
      return;
    }
    this.warned.add(warning);
    try {
      this.deps.warn(ACCOUNT_WARNINGS[warning], detail);
    } catch {
      // A failing logger must not break an account flow.
    }
  }

  private liveFields(): Partial<AccountState> {
    const { deps } = this;
    if (this.availability === null) {
      return {};
    }
    try {
      const firebase = deps.getFirebase();
      return liveAccountFields({
        staticReason: this.availability.reason,
        hasFirebase: firebase !== null,
        auth: deps.getAuthUser(),
        canSavePlayer: deps.canSavePlayer(),
        user: firebase?.describeCurrentUser() ?? null,
      });
    } catch {
      // Keep the last known values rather than throw into a listener.
      return {};
    }
  }
}
