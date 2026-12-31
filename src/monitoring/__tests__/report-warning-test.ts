import type * as ReportWarningModule from '@/monitoring/report-warning';

const mockCaptureWarning = jest.fn();

jest.mock('@/monitoring/sentry', () => ({
  captureSentryWarning: (...args: unknown[]) => mockCaptureWarning(...args),
}));

function load() {
  let api!: typeof ReportWarningModule;
  jest.isolateModules(() => {
    api = jest.requireActual('@/monitoring/report-warning');
  });
  return api;
}

let warn: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  warn.mockRestore();
});

describe('reportWarning', () => {
  it('logs the same console warning as before and reports it to Sentry', () => {
    const { reportWarning } = load();
    const error = new Error('boom');
    reportWarning('Could not generate level', 7, error);
    expect(warn).toHaveBeenCalledWith('Could not generate level', 7, error);
    expect(mockCaptureWarning).toHaveBeenCalledWith('Could not generate level', [7, error]);
  });

  it('logs a message with nothing attached on its own', () => {
    const { reportWarning } = load();
    reportWarning('Saved player data could not be read');
    expect(warn).toHaveBeenCalledWith('Saved player data could not be read');
    expect(mockCaptureWarning).toHaveBeenCalledWith('Saved player data could not be read', []);
  });

  it('reports each message to Sentry once per session, but logs it every time', () => {
    const { reportWarning } = load();
    reportWarning('Could not save player data', new Error('one'));
    reportWarning('Could not save player data', new Error('two'));
    reportWarning('Could not store the daily reward date', new Error('three'));
    expect(warn).toHaveBeenCalledTimes(3);
    expect(mockCaptureWarning).toHaveBeenCalledTimes(2);
  });
});
