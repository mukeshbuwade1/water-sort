import { type GoogleSignInLoad } from '@/account/types';

/**
 * iOS and web (and Jest by default): Google sign-in is Android only, so this build references no
 * native module at all. Android uses `load-google-sign-in.android.ts`.
 */
export function loadGoogleSignIn(): GoogleSignInLoad {
  return { native: null, reason: 'unsupportedPlatform' };
}
