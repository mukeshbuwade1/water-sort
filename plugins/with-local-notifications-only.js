/**
 * Keeps the game's notifications on the phone. expo-notifications brings Firebase Cloud Messaging
 * for remote push, and FCM registers the phone for a push token at every launch by default. The
 * game only schedules reminders on the phone itself (src/reminders), so this plugin turns FCM's
 * auto-init off: no push token is made and nothing is sent to FCM.
 *
 * Written in CommonJS so that Expo can load it by path from app.config.ts.
 */
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/** FCM's manifest switch for registering a push token at launch. */
const FCM_AUTO_INIT_META_DATA = 'firebase_messaging_auto_init_enabled';

/** Adds `<meta-data android:name="firebase_messaging_auto_init_enabled" android:value="false">`. */
function turnOffFcmAutoInit(androidManifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(
    application,
    FCM_AUTO_INIT_META_DATA,
    'false',
  );
  return androidManifest;
}

function withLocalNotificationsOnly(config) {
  return withAndroidManifest(config, (modConfig) => {
    modConfig.modResults = turnOffFcmAutoInit(modConfig.modResults);
    return modConfig;
  });
}

module.exports = withLocalNotificationsOnly;
module.exports.FCM_AUTO_INIT_META_DATA = FCM_AUTO_INIT_META_DATA;
module.exports.turnOffFcmAutoInit = turnOffFcmAutoInit;
