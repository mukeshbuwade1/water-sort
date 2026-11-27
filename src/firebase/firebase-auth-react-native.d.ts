import { type Persistence, type ReactNativeAsyncStorage } from 'firebase/auth';

/**
 * TypeScript resolves `firebase/auth` to the public typings, which leave out this React Native
 * export. At runtime Metro loads the React Native build of `@firebase/auth`, which has it.
 */
declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
