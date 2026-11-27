import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReactNativePersistence, type Persistence } from 'firebase/auth';

/** Keeps the signed-in guest in AsyncStorage, so the same uid comes back after a restart. */
export function getAuthPersistence(): Persistence {
  return getReactNativePersistence(AsyncStorage);
}
