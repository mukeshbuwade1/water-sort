/**
 * Keeps the game's data on this phone only: no cloud backup and no device-to-device transfer.
 *
 * `android.allowBackup: false` (app.config.ts) turns backup off up to Android 11. From Android 12
 * (API 31) it still lets a new phone copy the app's data in a device-to-device transfer, including
 * the Firebase refresh token, the saved game and the granted purchase tokens. This plugin adds
 * `android:dataExtractionRules`, which on Android 12 and later excludes every data domain from both
 * cloud backup and device transfer. Signed-in players get their save back from the cloud instead.
 *
 * Written in CommonJS so that Expo can load it by path from app.config.ts.
 */
const fs = require('node:fs');
const path = require('node:path');

const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const RULES_FILE_NAME = 'data_extraction_rules.xml';
const RULES_RESOURCE = '@xml/data_extraction_rules';

/** Every domain Android 12's data extraction rules know, credential- and device-protected. */
const DATA_DOMAINS = [
  'root',
  'file',
  'database',
  'sharedpref',
  'external',
  'device_root',
  'device_file',
  'device_database',
  'device_sharedpref',
];

function excludeEveryDomain(indent) {
  return DATA_DOMAINS.map((domain) => `${indent}<exclude domain="${domain}" path="." />`).join(
    '\n',
  );
}

/** The rules file: every domain excluded from cloud backup and from device transfer. */
const DATA_EXTRACTION_RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<!-- Written by plugins/with-no-device-transfer.js: none of the game's data leaves this phone. -->
<data-extraction-rules>
  <cloud-backup>
${excludeEveryDomain('    ')}
  </cloud-backup>
  <device-transfer>
${excludeEveryDomain('    ')}
  </device-transfer>
</data-extraction-rules>
`;

/** Points the manifest's <application> at the rules file. */
function setDataExtractionRules(androidManifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
  application.$['android:dataExtractionRules'] = RULES_RESOURCE;
  return androidManifest;
}

/** Writes the rules file into `res/xml` of the generated Android project. */
async function writeDataExtractionRules(platformProjectRoot) {
  const directory = path.join(platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
  await fs.promises.mkdir(directory, { recursive: true });
  await fs.promises.writeFile(path.join(directory, RULES_FILE_NAME), DATA_EXTRACTION_RULES_XML);
}

function withNoDeviceTransfer(config) {
  const withRulesAttribute = withAndroidManifest(config, (modConfig) => {
    modConfig.modResults = setDataExtractionRules(modConfig.modResults);
    return modConfig;
  });
  return withDangerousMod(withRulesAttribute, [
    'android',
    async (modConfig) => {
      // Introspection (`expo config --type introspect`) reads the config and must not write files.
      if (!modConfig.modRequest.introspect) {
        await writeDataExtractionRules(modConfig.modRequest.platformProjectRoot);
      }
      return modConfig;
    },
  ]);
}

module.exports = withNoDeviceTransfer;
module.exports.DATA_DOMAINS = DATA_DOMAINS;
module.exports.DATA_EXTRACTION_RULES_XML = DATA_EXTRACTION_RULES_XML;
module.exports.RULES_RESOURCE = RULES_RESOURCE;
module.exports.setDataExtractionRules = setDataExtractionRules;
module.exports.writeDataExtractionRules = writeDataExtractionRules;
