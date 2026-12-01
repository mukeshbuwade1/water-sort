import { runDeleteAccount, runSignOut } from '@/account/account-actions';
import { AccountCore, type AccountDeps, type AccountFirebase } from '@/account/account-core';
import { resolveStaticAvailability } from '@/account/account-state';
import { runSignIn } from '@/account/sign-in-flow';
import { type AccountPlacement, type AccountState } from '@/account/types';

export type { AccountDeps, AccountFirebase } from '@/account/account-core';

/** The account controller. Call its functions as methods: `controller.start()`. */
export type AccountController = {
  /** Works out rows 1 to 4 of Table A, then follows auth, ID-token and player changes. Once. */
  start(): void;
  getState(): AccountState;
  subscribe(listener: () => void): () => void;
  /** AC-13: false, doing nothing, unless sign-in is available for a guest and nothing is busy. */
  signInWithGoogle(placement: AccountPlacement): boolean;
  /** AC-20: false, doing nothing, unless a Google account is signed in and nothing is busy. */
  signOut(): boolean;
  /** AC-21: the same guard as `signOut`. */
  deleteAccount(): boolean;
  /** Clears the notice; does nothing while an action is busy. */
  clearNotice(): void;
};

/**
 * All account logic, without React, React Native or the Firebase SDK: the native module, Firebase
 * Auth, guest auth, cloud save, the player store, analytics and timers come in through
 * `AccountDeps`, so every flow is tested with fakes. Nothing here throws into a caller.
 */
class AccountMachine implements AccountController {
  private readonly core: AccountCore;
  private started = false;

  constructor(deps: AccountDeps) {
    this.core = new AccountCore(deps);
  }

  getState(): AccountState {
    return this.core.state;
  }

  subscribe(listener: () => void): () => void {
    return this.core.subscribe(listener);
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    const { core } = this;
    const { deps } = core;
    try {
      core.availability = resolveStaticAvailability({
        platformOS: deps.platformOS,
        load: deps.loadNative,
        webClientId: deps.webClientId,
        hasNativeFirebase: deps.hasNativeFirebase,
      });
      if (core.availability.reason !== null) {
        core.warnOnce('G1', core.availability.reason);
      }
      const recompute = () => core.update();
      deps.subscribeAuthUser(recompute);
      deps.subscribePlayer(recompute);
      deps.getFirebase()?.subscribeIdToken(recompute);
    } catch {
      // Startup must never throw into the app; the state still reflects what is known.
    }
    core.update();
  }

  signInWithGoogle(placement: AccountPlacement): boolean {
    const { core } = this;
    const { state } = core;
    const { native } = core;
    const { webClientId } = core.deps;
    const firebase = this.firebase();
    if (
      state.signIn !== 'available' ||
      state.kind !== 'guest' ||
      state.busy !== null ||
      native === null ||
      webClientId === null ||
      firebase === null
    ) {
      return false;
    }
    core.generation += 1;
    core.update({ busy: 'signIn', notice: null });
    void runSignIn(core, { generation: core.generation, placement, native, webClientId, firebase });
    return true;
  }

  signOut(): boolean {
    const firebase = this.accountActionFirebase();
    if (firebase === null) {
      return false;
    }
    const { core } = this;
    core.generation += 1;
    core.update({ busy: 'signOut', notice: null });
    void runSignOut(core, { generation: core.generation, firebase });
    return true;
  }

  deleteAccount(): boolean {
    const firebase = this.accountActionFirebase();
    if (firebase === null) {
      return false;
    }
    const { core } = this;
    core.generation += 1;
    core.update({ busy: 'delete', notice: null });
    void runDeleteAccount(core, { generation: core.generation, firebase });
    return true;
  }

  clearNotice(): void {
    const { core } = this;
    if (core.state.busy === null && core.state.notice !== null) {
      core.update({ notice: null });
    }
  }

  private firebase(): AccountFirebase | null {
    try {
      return this.core.deps.getFirebase();
    } catch {
      return null;
    }
  }

  /** AC-20's guard: a Google account, nothing busy, Firebase services and local saving on. */
  private accountActionFirebase(): AccountFirebase | null {
    const { core } = this;
    const firebase = this.firebase();
    if (
      core.state.kind !== 'google' ||
      core.state.busy !== null ||
      firebase === null ||
      !this.canSavePlayer()
    ) {
      return null;
    }
    return firebase;
  }

  private canSavePlayer(): boolean {
    try {
      return this.core.deps.canSavePlayer();
    } catch {
      return false;
    }
  }
}

/** Makes the account controller. Creating it calls nothing native and starts no async work. */
export function createAccountController(deps: AccountDeps): AccountController {
  return new AccountMachine(deps);
}
