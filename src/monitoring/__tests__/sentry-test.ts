import type * as SentryModule from '@/monitoring/sentry';

const mockInit = jest.fn();
const mockCapture = jest.fn();

jest.mock('@sentry/react-native', () => ({
  init: (...args: unknown[]) => mockInit(...args),
  captureException: (...args: unknown[]) => mockCapture(...args),
}));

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
