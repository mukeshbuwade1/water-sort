/**
 * Unity LevelPlay needs one Gradle dependency per ad network it mediates, and
 * `unity-levelplay-mediation` has no Expo config plugin of its own. This adds those dependencies to
 * `android/app/build.gradle`. The networks are Unity Ads and Google AdMob (ironSource Ads is built
 * into the LevelPlay SDK).
 *
 * The AdMob adapter brings Google's Next Gen Mobile Ads SDK (`ads-mobile-sdk`), which must not sit
 * beside the classic SDK (`play-services-ads`): Google's setup excludes the classic one from every
 * configuration, so this does too. `react-native-google-mobile-ads` is switched to its Next Gen
 * backend in `app.config.ts` for the same reason; the app uses it only for the consent form.
 * LevelPlay passes the AdMob app ID to the SDK from its dashboard, and the manifest keeps it too.
 *
 * Add a network here only after it is set up in the LevelPlay dashboard (its account, app and
 * instances), then rebuild: the adapters are native code, so they change the native fingerprint.
 * Adapters and the Google SDK each supports:
 * https://docs.unity.com/en-us/grow/levelplay/sdk/android/mediation-networks
 *
 * Written in CommonJS so that Expo can load it by path from app.config.ts.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

/** Mediation adapters, as Gradle coordinates. */
const MEDIATION_ADAPTERS = [
  'com.unity3d.ads-mediation:unityads-adapter:5.17.0',
  // Declares Google's Next Gen SDK (ads-mobile-sdk 1.7.0) as its own dependency.
  'com.unity3d.ads-mediation:admob-adapter:5.21.0',
];

/** Google's classic Mobile Ads SDK modules, kept out of the app in favour of the Next Gen SDK. */
const EXCLUDED_MODULES = [
  { group: 'com.google.android.gms', module: 'play-services-ads' },
  { group: 'com.google.android.gms', module: 'play-services-ads-lite' },
];

const MARKER = '// levelplay mediation adapters';

/** Adds the adapters and the exclusions once; running it again changes nothing. */
function addAdapters(buildGradle) {
  if (buildGradle.includes(MARKER)) {
    return buildGradle;
  }
  const lines = MEDIATION_ADAPTERS.map((coordinates) => `    implementation "${coordinates}"`);
  const block = `    ${MARKER}\n${lines.join('\n')}\n`;
  const excludes = EXCLUDED_MODULES.map(
    ({ group, module }) => `    exclude group: "${group}", module: "${module}"`,
  );
  const exclusions = `\n${MARKER}: Next Gen Mobile Ads SDK only\nconfigurations.configureEach {\n${excludes.join('\n')}\n}\n`;
  return `${buildGradle.replace(/dependencies\s*\{\n/, (match) => `${match}${block}`)}${exclusions}`;
}

function withLevelPlay(config) {
  return withAppBuildGradle(config, (modConfig) => {
    modConfig.modResults.contents = addAdapters(modConfig.modResults.contents);
    return modConfig;
  });
}

module.exports = withLevelPlay;
module.exports.addAdapters = addAdapters;
module.exports.MEDIATION_ADAPTERS = MEDIATION_ADAPTERS;
module.exports.EXCLUDED_MODULES = EXCLUDED_MODULES;
