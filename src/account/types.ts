import { type GoogleLinkResult } from '@/firebase/google-account';

/**
 * The account types: the native Google sign-in module, the account state components read, and the
 * notices the account actions leave. Only the Android loader builds a native module; everything
 * else sees `null` and a reason.
 */

/** The local Expo module `WaterSortGoogleSignIn` (modules/water-sort-google-sign-in). */
export type NativeGoogleSignIn = {
  /** Opens Credential Manager's Sign in with Google sheet and resolves to the Google ID token. */
  getGoogleIdToken(webClientId: string): Promise<string>;
  clearCredentialState(): Promise<void>;
};

/** Why this build has no Google sign-in module: Expo Go, not in the build, or not Android. */
export type GoogleSignInUnavailableReason = 'expoGo' | 'notInBuild' | 'unsupportedPlatform';

export type GoogleSignInLoad =
  | { native: NativeGoogleSignIn; reason: null }
  | { native: null; reason: GoogleSignInUnavailableReason };

/** Where an account action started: the between-level pop-up, Settings or Profile. */
export type AccountPlacement = 'prompt' | 'settings' | 'profile';

export type SignInAvailability = 'available' | 'connecting' | 'unavailable';

/** Table A: why sign-in is unavailable. */
export type AccountUnavailableReason =
  GoogleSignInUnavailableReason | 'noClientId' | 'notConfigured' | 'firebaseOff' | 'localSaveOff';

/** `unknown` until the signed-in user is known; `google` once a Google account is linked. */
export type AccountKind = 'unknown' | 'guest' | 'google';

export type AccountBusy = 'signIn' | 'signOut' | 'delete';

/** Why a sign-in failed (Table E), apart from a cancel, which leaves no notice. */
export type SignInFailureReason = 'no_account' | 'network' | 'unavailable' | 'other';

export type DeleteFailureReason = 'network' | 'wrong_account' | 'other';

/** The result an account action leaves for the UI (Table M). */
export type AccountNotice =
  | { kind: 'signInFailed'; reason: SignInFailureReason; placement: AccountPlacement }
  | { kind: 'signedIn'; result: GoogleLinkResult; placement: AccountPlacement }
  | { kind: 'signOutFailed' }
  | { kind: 'signedOut' }
  | { kind: 'deleteFailed'; reason: DeleteFailureReason }
  | { kind: 'deleted' };

/** The account state. The snapshot object is frozen, and replaced only when a value changes. */
export type AccountState = Readonly<{
  signIn: SignInAvailability;
  /** Non-null exactly when `signIn` is `unavailable`. */
  unavailableReason: AccountUnavailableReason | null;
  kind: AccountKind;
  /** The Google account's email, only while `kind` is `google`. Shown in Profile; never sent. */
  email: string | null;
  busy: AccountBusy | null;
  notice: AccountNotice | null;
}>;
