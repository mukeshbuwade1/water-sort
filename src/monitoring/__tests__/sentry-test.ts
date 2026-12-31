import type * as SentryModule from '@/monitoring/sentry';

const mockInit = jest.fn();
const mockCapture = jest.fn();
const mockCaptureMessage = jest.fn();

jest.mock('@sentry/react-native', () => ({
  init: (...args: unknown[]) => mockInit(...args),
  captureException: (...args: unknown[]) => mockCapture(...args),
  captureMessage: (...args: unknown[]) => mockCaptureMessage(...args),
}));

jest.mock('expo-updates', () => ({ channel: 'preview' }));

const DSN = 'https://abc123@o4500000.ingest.sentry.io/4500001';

function load() {
  let api!: typeof SentryModule;
  jest.isolateModules(() => {
    api = jest.requireActual('@/monitoring/sentry');
  });
  return api;
}

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.EXPO_PUBLIC_SENTRY_DSN;
});

describe('startSentry and captureSentryError', () => {
  it('does nothing without a DSN', () => {
    const { startSentry, captureSentryError } = load();
    startSentry();
    captureSentryError(new Error('boom'));
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('starts Sentry with the options, then sends the errors it is given', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    const { startSentry, captureSentryError } = load();
    startSentry();
    expect(mockInit).toHaveBeenCalledWith(
      expect.objectContaining({ dsn: DSN, sendDefaultPii: false, tracesSampleRate: 0 }),
    );
    const error = new Error('boom');
    captureSentryError(error);
    expect(mockCapture).toHaveBeenCalledWith(error);
  });

  it("reports a release build under its update channel's name", () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    const wasDev = __DEV__;
    Object.assign(globalThis, { __DEV__: false });
    try {
      load().startSentry();
    } finally {
      Object.assign(globalThis, { __DEV__: wasDev });
    }
    expect(mockInit).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, environment: 'preview' }),
    );
  });

  it('never throws when Sentry does', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    mockInit.mockImplementationOnce(() => {
      throw new Error('no native module');
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { startSentry, captureSentryError } = load();
    expect(() => startSentry()).not.toThrow();
    expect(() => captureSentryError(new Error('boom'))).not.toThrow();
    expect(mockCapture).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('captureSentryWarning', () => {
  it('sends a warning raised before Sentry started once it starts', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    const { startSentry, captureSentryWarning } = load();
    captureSentryWarning('Firebase is off', ['noConfig']);
    expect(mockCaptureMessage).not.toHaveBeenCalled();
    startSentry();
    expect(mockCaptureMessage).toHaveBeenCalledWith('Firebase is off', {
      level: 'warning',
      extra: { message: 'Firebase is off', details: ['noConfig'] },
    });
  });

  it('sends the thrown error with its stack, and the message alongside', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    const { startSentry, captureSentryWarning } = load();
    startSentry();
    const error = new Error('disk full');
    captureSentryWarning('Could not save player data', [error]);
    expect(mockCapture).toHaveBeenCalledWith(error, {
      level: 'warning',
      extra: { message: 'Could not save player data', details: [error] },
    });
    expect(mockCaptureMessage).not.toHaveBeenCalled();
  });

  it('drops warnings in a build without a DSN, and never throws', () => {
    const { startSentry, captureSentryWarning } = load();
    captureSentryWarning('before', []);
    startSentry();
    expect(() => captureSentryWarning('after', [])).not.toThrow();
    expect(mockCaptureMessage).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
  });
});
