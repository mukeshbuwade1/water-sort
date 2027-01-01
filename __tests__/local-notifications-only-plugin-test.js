import withLocalNotificationsOnly, {
  FCM_AUTO_INIT_META_DATA,
  turnOffFcmAutoInit,
} from '../plugins/with-local-notifications-only';

/** The smallest manifest the Android config helpers accept, as xml2js parses it. */
function minimalManifest() {
  return {
    manifest: {
      $: { 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      application: [{ $: { 'android:name': '.MainApplication' } }],
    },
  };
}

describe('with-local-notifications-only config plugin', () => {
  it("turns FCM's push token auto-init off in <application>", () => {
    const manifest = turnOffFcmAutoInit(minimalManifest());
    expect(manifest.manifest.application[0]['meta-data']).toEqual([
      {
        $: { 'android:name': 'firebase_messaging_auto_init_enabled', 'android:value': 'false' },
      },
    ]);
    expect(FCM_AUTO_INIT_META_DATA).toBe('firebase_messaging_auto_init_enabled');
  });

  it('adds the switch once when it runs twice', () => {
    const manifest = turnOffFcmAutoInit(turnOffFcmAutoInit(minimalManifest()));
    expect(manifest.manifest.application[0]['meta-data']).toHaveLength(1);
  });

  it('is a config plugin: it returns the config with its manifest mod added', () => {
    const config = withLocalNotificationsOnly({ name: 'test', slug: 'test' });
    expect(config.name).toBe('test');
    expect(Object.keys(config.mods?.android ?? {})).toContain('manifest');
  });
});
