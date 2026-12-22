// Learn more https://docs.expo.dev/guides/customizing-metro/
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

// Expo's default Metro config, plus Sentry's Debug IDs in the bundle and its source maps, so a
// crash report can show the original code. Harmless in a build without a Sentry DSN.
module.exports = getSentryExpoConfig(__dirname);
