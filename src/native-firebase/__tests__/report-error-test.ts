import { reportError } from '@/native-firebase/report-error';

const mockRecordError = jest.fn();
const mockGetCrashlytics = jest.fn(() => ({ name: 'crashlytics' }));
const mockGetNativeFirebase = jest.fn();
const mockCaptureSentry = jest.fn();

jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => mockGetCrashlytics(),
  recordError: (...args: unknown[]) => mockRecordError(...args),
}));
jest.mock('@/monitoring', () => ({
  captureSentryError: (...args: unknown[]) => mockCaptureSentry(...args),
}));
jest.mock('@/native-firebase/native-firebase', () => ({
  getNativeFirebase: () => mockGetNativeFirebase(),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('reportError', () => {
  it('does nothing while native Firebase is off', () => {
    mockGetNativeFirebase.mockReturnValue(null);
    reportError(new Error('boom'));
    expect(mockRecordError).not.toHaveBeenCalled();
  });

  it('still sends the error to Sentry while native Firebase is off', () => {
    mockGetNativeFirebase.mockReturnValue(null);
    const error = new Error('boom');
    reportError(error);
    expect(mockCaptureSentry).toHaveBeenCalledWith(error);
  });

  it('records the error as a non-fatal report when native Firebase is on', () => {
    mockGetNativeFirebase.mockReturnValue({});
    const error = new Error('boom');
    reportError(error);
    expect(mockRecordError).toHaveBeenCalledWith({ name: 'crashlytics' }, error);
  });

  it('wraps a thrown value that is not an Error', () => {
    mockGetNativeFirebase.mockReturnValue({});
    reportError('plain text');
    const recorded = mockRecordError.mock.calls[0][1] as Error;
    expect(recorded).toBeInstanceOf(Error);
    expect(recorded.message).toBe('plain text');
  });

  it('never throws, even when Crashlytics does', () => {
    mockGetNativeFirebase.mockReturnValue({});
    mockRecordError.mockImplementationOnce(() => {
      throw new Error('native failure');
    });
    expect(() => reportError(new Error('boom'))).not.toThrow();
    expect(mockCaptureSentry).toHaveBeenCalledTimes(1);
  });
});
