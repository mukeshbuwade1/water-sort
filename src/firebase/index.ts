/**
 * Firebase: the app's connection, the anonymous guest sign-in that cloud save builds on, and the
 * Auth calls behind Google sign-in.
 */
export { type AuthStatus, type AuthUserState } from '@/firebase/auth-types';
export {
  checkCurrentUser,
  type CurrentUserInfo,
  deleteCurrentUser,
  describeCurrentUser,
  type GoogleLinkResult,
  linkGoogle,
  reauthenticateGoogle,
  signOutCurrentUser,
  subscribeIdToken,
  type UserPresence,
} from '@/firebase/google-account';
export { getAuthUserSnapshot, startGuestAuth, subscribeAuthUser } from '@/firebase/guest-auth';
export { getFirebaseServices, type FirebaseServices } from '@/firebase/services';
export { useAuthUser } from '@/firebase/use-auth-user';
