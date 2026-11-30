/**
 * Reads the Google sign-in environment variable. Expo inlines `EXPO_PUBLIC_` values at bundle time
 * only for static dot-notation reads. This is the only file that reads it; see
 * `parseWebClientId` for the check.
 */
export function readGoogleWebClientId(): string | undefined {
  return process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
}
