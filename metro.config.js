// Learn more https://docs.expo.dev/guides/customizing-metro/
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

// Expo's default Metro config, plus Sentry's Debug IDs in the bundle and its source maps, so a
// crash report can show the original code. Harmless in a build without a Sentry DSN. Sentry's
// web session replay and feedback widget stay out of the bundle (about 190 KB): the game uses
// neither.
module.exports = getSentryExpoConfig(__dirname, {
  includeWebReplay: false,
  includeWebFeedback: false,
});
