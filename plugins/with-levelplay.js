/**
 * Unity LevelPlay needs one Gradle dependency per ad network it mediates, and
 * `unity-levelplay-mediation` has no Expo config plugin of its own. This adds those dependencies to
 * `android/app/build.gradle`. Unity Ads is the first network; Google AdMob joins the same way once
 * its account is approved (`com.unity3d.ads-mediation:admob-adapter`, plus the AdMob app ID that
 * `react-native-google-mobile-ads` already puts in the manifest).
 *
 * Add a network here only after it is set up in the LevelPlay dashboard (its account, app and
 * placements), then rebuild: the adapters are native code, so they change the native fingerprint.
 * Adapters: https://repo1.maven.org/maven2/com/unity3d/ads-mediation/
 *
 * Written in CommonJS so that Expo can load it by path from app.config.ts.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

/** Mediation adapters, as Gradle coordinates. */
const MEDIATION_ADAPTERS = ['com.unity3d.ads-mediation:unityads-adapter:5.17.0'];

const MARKER = '// levelplay mediation adapters';

/** Adds the adapters to the `dependencies` block once; running it again changes nothing. */
function addAdapters(buildGradle) {
  if (buildGradle.includes(MARKER)) {
    return buildGradle;
  }
  const lines = MEDIATION_ADAPTERS.map((coordinates) => `    implementation "${coordinates}"`);
  const block = `    ${MARKER}\n${lines.join('\n')}\n`;
  return buildGradle.replace(/dependencies\s*\{\n/, (match) => `${match}${block}`);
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
