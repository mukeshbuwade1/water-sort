/**
 * Accounts (Android only): link the guest's progress to a Google account through Credential
 * Manager and Firebase Auth, sign out, and delete the account. In Expo Go, on iOS and on web, or
 * when the build is not configured, sign-in shows as unavailable and nothing throws.
 */
export {
  clearAccountNotice,
  deleteAccount,
  getAccountState,
  signInWithGoogle,
  signOutAccount,
  startAccount,
  subscribeAccount,
} from '@/account/account';
export {
  type AccountBusy,
  type AccountKind,
  type AccountNotice,
  type AccountPlacement,
  type AccountState,
  type AccountUnavailableReason,
  type DeleteFailureReason,
  type SignInAvailability,
  type SignInFailureReason,
} from '@/account/types';
export { useAccount } from '@/account/use-account';
