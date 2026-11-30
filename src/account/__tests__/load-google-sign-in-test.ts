import { loadGoogleSignIn as loadDefault } from '@/account/load-google-sign-in';
import type * as AndroidLoader from '@/account/load-google-sign-in.android';

jest.mock('expo', () => ({
  isRunningInExpoGo: jest.fn(),
  requireOptionalNativeModule: jest.fn(),
}));

type ExpoMock = Record<'isRunningInExpoGo' | 'requireOptionalNativeModule', jest.Mock>;

function setup({ expoGo = false, module }: { expoGo?: boolean; module?: () => unknown } = {}) {
  jest.resetModules();
  const expo = jest.requireMock<ExpoMock>('expo');
  expo.isRunningInExpoGo.mockReset().mockReturnValue(expoGo);
  expo.requireOptionalNativeModule.mockReset().mockImplementation(module ?? (() => null));
  const { loadGoogleSignIn } = jest.requireActual<typeof AndroidLoader>(
    '@/account/load-google-sign-in.android',
  );
  return { expo, loadGoogleSignIn };
}

const NATIVE = {
  getGoogleIdToken: jest.fn(),
  clearCredentialState: jest.fn(),
};

describe('loadGoogleSignIn on Android (AC-8)', () => {
  it('returns expoGo in Expo Go, without looking the module up', () => {
    const { expo, loadGoogleSignIn } = setup({ expoGo: true, module: () => NATIVE });
    expect(loadGoogleSignIn()).toEqual({ native: null, reason: 'expoGo' });
    expect(expo.requireOptionalNativeModule).not.toHaveBeenCalled();
  });

  it('returns the module when it has both functions', () => {
    const { expo, loadGoogleSignIn } = setup({ module: () => NATIVE });
    expect(loadGoogleSignIn()).toEqual({ native: NATIVE, reason: null });
    expect(expo.requireOptionalNativeModule).toHaveBeenCalledWith('WaterSortGoogleSignIn');
  });

  it('returns notInBuild when the module is missing', () => {
    const { loadGoogleSignIn } = setup({ module: () => null });
    expect(loadGoogleSignIn()).toEqual({ native: null, reason: 'notInBuild' });
  });

  it.each([
    { getGoogleIdToken: jest.fn() },
    { clearCredentialState: jest.fn() },
    { getGoogleIdToken: 'x', clearCredentialState: jest.fn() },
  ])('returns notInBuild when a function is missing (%#)', (module) => {
    const { loadGoogleSignIn } = setup({ module: () => module });
    expect(loadGoogleSignIn()).toEqual({ native: null, reason: 'notInBuild' });
  });

  it('returns notInBuild when the lookup throws', () => {
    const { loadGoogleSignIn } = setup({
      module: () => {
        throw new Error('boom');
      },
    });
    expect(loadGoogleSignIn()).toEqual({ native: null, reason: 'notInBuild' });
  });
});

describe('loadGoogleSignIn on iOS, web and Jest (AC-8)', () => {
  it('returns unsupportedPlatform and looks nothing up', () => {
    const expo = jest.requireMock<ExpoMock>('expo');
    expo.requireOptionalNativeModule.mockReset();
    expect(loadDefault()).toEqual({ native: null, reason: 'unsupportedPlatform' });
    expect(expo.requireOptionalNativeModule).not.toHaveBeenCalled();
  });
});
