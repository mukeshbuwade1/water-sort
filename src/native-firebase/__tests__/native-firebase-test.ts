import {
  createNativeFirebaseGetter,
  getNativeFirebase,
  NATIVE_FIREBASE_OFF_WARNING,
} from '@/native-firebase/native-firebase';
import { type NativeFirebase, type NativeFirebaseLoad } from '@/native-firebase/types';

const N1 =
  'Firebase Analytics, Remote Config and Crashlytics are off in this build (Expo Go, no google-services.json, or not Android), so no analytics or crash reports are sent and the game uses its built-in settings.';

const FAKE_NATIVE = { analytics: {}, remoteConfig: {} } as unknown as NativeFirebase;

afterEach(() => {
  jest.restoreAllMocks();
});

describe('createNativeFirebaseGetter', () => {
  it('uses the N1 message from Table W', () => {
    expect(NATIVE_FIREBASE_OFF_WARNING).toBe(N1);
  });

  it.each(['expoGo', 'notConfigured', 'unsupportedPlatform', 'loadFailed'] as const)(
    'decides once and warns N1 once with the reason %s',
    (reason) => {
      const load = jest.fn((): NativeFirebaseLoad => ({ native: null, reason }));
      const warn = jest.fn();
      const get = createNativeFirebaseGetter(load, warn);
      expect(load).not.toHaveBeenCalled();
      expect(get()).toBeNull();
      expect(get()).toBeNull();
      expect(get()).toBeNull();
      expect(load).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(N1, reason);
    },
  );

  it('returns the same adapter every time, with no warning', () => {
    const load = jest.fn((): NativeFirebaseLoad => ({ native: FAKE_NATIVE, reason: null }));
    const warn = jest.fn();
    const get = createNativeFirebaseGetter(load, warn);
    expect(get()).toBe(FAKE_NATIVE);
    expect(get()).toBe(FAKE_NATIVE);
    expect(load).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it('turns a throwing loader into loadFailed without throwing', () => {
    const load = jest.fn((): NativeFirebaseLoad => {
      throw new Error('boom');
    });
    const warn = jest.fn();
    const get = createNativeFirebaseGetter(load, warn);
    expect(() => get()).not.toThrow();
    expect(get()).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(N1, 'loadFailed');
  });
});

describe('getNativeFirebase outside Android', () => {
  it('is null (unsupportedPlatform) and warns N1 once', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(getNativeFirebase()).toBeNull();
    expect(getNativeFirebase()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(N1, 'unsupportedPlatform');
  });
});
