import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';

import { type GoogleSignInLoad, type NativeGoogleSignIn } from '@/account/types';

/** The local Expo module's JavaScript name (modules/water-sort-google-sign-in). */
const MODULE_NAME = 'WaterSortGoogleSignIn';

type MaybeModule = Partial<Record<keyof NativeGoogleSignIn, unknown>> | null;

function isNativeGoogleSignIn(module: MaybeModule): module is NativeGoogleSignIn {
  return (
    module !== null &&
    typeof module.getGoogleIdToken === 'function' &&
    typeof module.clearCredentialState === 'function'
  );
}

/**
 * Android: the local Credential Manager module, when this build has it. Expo Go has none of its
 * native code, so it is not looked up there at all. The lookup runs inside `try`, so a missing or
 * broken module turns into `notInBuild` instead of a crash.
 */
export function loadGoogleSignIn(): GoogleSignInLoad {
  if (isRunningInExpoGo()) {
    return { native: null, reason: 'expoGo' };
  }
  try {
    const native = requireOptionalNativeModule<MaybeModule>(MODULE_NAME);
    return isNativeGoogleSignIn(native) ? { native, reason: null } : notInBuild();
  } catch {
    return notInBuild();
  }
}

function notInBuild(): GoogleSignInLoad {
  return { native: null, reason: 'notInBuild' };
}
