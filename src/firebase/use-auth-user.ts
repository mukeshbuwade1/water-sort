import { useSyncExternalStore } from 'react';

import { type AuthUserState } from '@/firebase/auth-types';
import { getAuthUserSnapshot, subscribeAuthUser } from '@/firebase/guest-auth';

/** The guest's auth status and uid, re-rendering when either changes. For cloud save; never shown. */
export function useAuthUser(): AuthUserState {
  return useSyncExternalStore(subscribeAuthUser, getAuthUserSnapshot, getAuthUserSnapshot);
}
