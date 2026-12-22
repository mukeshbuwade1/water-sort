import { buildSentryOptions, isSentryBuild, parseSentryDsn } from '@/monitoring/sentry-config';

const DSN = 'https://abc123@o4500000.ingest.sentry.io/4500001';

describe('parseSentryDsn', () => {
  it('accepts a well-formed DSN and trims it', () => {
    expect(parseSentryDsn(DSN)).toBe(DSN);
    expect(parseSentryDsn(`  ${DSN}\n`)).toBe(DSN);
  });

  it.each([undefined, '', '   ', 'not a dsn', 'http://abc@host/1', 'https://host/1', `${DSN}x`])(
    'rejects %p',
    (raw) => {
      expect(parseSentryDsn(raw)).toBeNull();
    },
  );
});

describe('isSentryBuild', () => {
  it('is true only with a valid DSN', () => {
    expect(isSentryBuild(DSN)).toBe(true);
    expect(isSentryBuild(undefined)).toBe(false);
    expect(isSentryBuild('nope')).toBe(false);
  });
});

describe('buildSentryOptions', () => {
  it('is null without a valid DSN', () => {
    expect(buildSentryOptions(undefined, false)).toBeNull();
    expect(buildSentryOptions('nope', false)).toBeNull();
  });

  it('reports in a release build, with no personal data and no tracing', () => {
    expect(buildSentryOptions(DSN, false)).toEqual({
      dsn: DSN,
      enabled: true,
      environment: 'production',
      sendDefaultPii: false,
      tracesSampleRate: 0,
      attachScreenshot: false,
      attachViewHierarchy: false,
      maxBreadcrumbs: 50,
    });
  });

  it('reports nothing in a development build', () => {
    expect(buildSentryOptions(DSN, true)).toMatchObject({
      enabled: false,
      environment: 'development',
    });
  });
});
