import { browserLocalPersistence, type Persistence } from 'firebase/auth';

/** The web build of `firebase/auth` has no React Native persistence, so web uses local storage. */
export function getAuthPersistence(): Persistence {
  return browserLocalPersistence;
}
