/** Firebase: the app's connection and the anonymous guest sign-in that cloud save builds on. */
export { type AuthStatus, type AuthUserState } from '@/firebase/auth-types';
export { getAuthUserSnapshot, startGuestAuth, subscribeAuthUser } from '@/firebase/guest-auth';
export { getFirebaseServices, type FirebaseServices } from '@/firebase/services';
export { useAuthUser } from '@/firebase/use-auth-user';
