import fs from 'fs';
import os from 'os';
import path from 'path';

import withNoDeviceTransfer, {
  DATA_DOMAINS,
  DATA_EXTRACTION_RULES_XML,
  RULES_RESOURCE,
  setDataExtractionRules,
  writeDataExtractionRules,
} from '../plugins/with-no-device-transfer';

/** The smallest manifest the Android config helpers accept, as xml2js parses it. */
function minimalManifest() {
  return {
    manifest: {
      $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      application: [{ $: { 'android:name': '.MainApplication', 'android:allowBackup': 'false' } }],
    },
  };
}

/** The <exclude> domains listed inside one section of the rules file. */
function excludedDomains(section) {
  const body = DATA_EXTRACTION_RULES_XML.split(`<${section}>`)[1]?.split(`</${section}>`)[0] ?? '';
  return [...body.matchAll(/<exclude domain="([a-z_]+)" path="\." \/>/g)].map((match) => match[1]);
}

describe('with-no-device-transfer config plugin', () => {
  it('points <application> at the rules file and keeps its other attributes', () => {
    const manifest = setDataExtractionRules(minimalManifest());
    expect(manifest.manifest.application[0].$).toEqual({
      'android:name': '.MainApplication',
      'android:allowBackup': 'false',
      'android:dataExtractionRules': '@xml/data_extraction_rules',
    });
    expect(RULES_RESOURCE).toBe('@xml/data_extraction_rules');
  });

  it('excludes every data domain from cloud backup and from device transfer', () => {
    expect(excludedDomains('cloud-backup')).toEqual(DATA_DOMAINS);
    expect(excludedDomains('device-transfer')).toEqual(DATA_DOMAINS);
    expect(DATA_DOMAINS).toEqual(
      expect.arrayContaining(['root', 'file', 'database', 'sharedpref', 'device_root']),
    );
    expect(DATA_EXTRACTION_RULES_XML).not.toContain('<include');
  });

  it('writes the rules file into res/xml of the Android project', async () => {
    const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'no-device-transfer-'));
    try {
      await writeDataExtractionRules(projectRoot);
      const written = fs.readFileSync(
        path.join(projectRoot, 'app/src/main/res/xml/data_extraction_rules.xml'),
        'utf8',
      );
      expect(written).toBe(DATA_EXTRACTION_RULES_XML);
    } finally {
      fs.rmSync(projectRoot, { recursive: true, force: true });
    }
  });

  it('is a config plugin: it returns the config with its Android mods added', () => {
    const config = withNoDeviceTransfer({ name: 'test', slug: 'test' });
    expect(config.name).toBe('test');
    expect(Object.keys(config.mods?.android ?? {})).toEqual(
      expect.arrayContaining(['manifest', 'dangerous']),
    );
  });
});
