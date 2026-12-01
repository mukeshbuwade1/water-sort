import { fitWithin, splitDataUrl } from '../../web/assets/js/image.js';
import { browserDetails, buildDeletionRequest, buildReport } from '../../web/assets/js/reports.js';

const values = {
  category: 'gameplay',
  message: 'Level 12 cannot be solved.',
  email: null,
  rating: 4,
};
const launch = { pid: 'FromTheLink1234567890', appVersion: '1.0.0' };
const browser = { userAgent: 'UA', language: 'en', screen: '1x1', timeZone: 'UTC' };

describe('buildReport', () => {
  it('marks an anonymous visitor and keeps the unverified player ID from the link', () => {
    const report = buildReport({
      type: 'bug',
      values,
      user: { uid: 'anon1', isAnonymous: true },
      launch,
      browser,
      hasScreenshot: true,
    });
    expect(report).toEqual({
      type: 'bug',
      category: 'gameplay',
      message: 'Level 12 cannot be solved.',
      email: null,
      rating: null,
      uid: 'anon1',
      signInProvider: 'anonymous',
      playerId: 'FromTheLink1234567890',
      playerIdVerified: false,
      app: launch,
      browser,
      hasScreenshot: true,
    });
  });

  it('uses the Google account as the verified player ID', () => {
    const report = buildReport({
      type: 'feedback',
      values,
      user: { uid: 'google1', isAnonymous: false },
      launch,
      browser,
      hasScreenshot: false,
    });
    expect(report.signInProvider).toBe('google.com');
    expect(report.playerId).toBe('google1');
    expect(report.playerIdVerified).toBe(true);
    expect(report.rating).toBe(4);
  });

  it('has no player ID when there is none in the link', () => {
    const report = buildReport({
      type: 'feedback',
      values,
      user: { uid: 'a', isAnonymous: true },
      launch: {},
      browser,
      hasScreenshot: false,
    });
    expect(report.playerId).toBeNull();
  });
});

describe('buildDeletionRequest', () => {
  it('copies the request fields and the visitor uid', () => {
    const request = buildDeletionRequest({
      values: { playerId: 'Abc123Def456Ghi789', email: null, reason: 'Done playing' },
      user: { uid: 'anon1' },
      launch: {},
      browser,
    });
    expect(request).toEqual({
      playerId: 'Abc123Def456Ghi789',
      email: null,
      reason: 'Done playing',
      uid: 'anon1',
      app: {},
      browser,
    });
  });
});

describe('browserDetails', () => {
  it('clips the user agent to 400 characters', () => {
    const details = browserDetails(
      { userAgent: 'u'.repeat(500), language: 'en-GB' },
      { width: 412, height: 915 },
    );
    expect(details.userAgent).toHaveLength(400);
    expect(details.language).toBe('en-GB');
    expect(details.screen).toBe('412x915');
  });
});

describe('image helpers', () => {
  it('fits a tall screenshot inside the limit without upscaling', () => {
    expect(fitWithin(1080, 2400, 1280)).toEqual({ width: 576, height: 1280 });
    expect(fitWithin(300, 200, 1280)).toEqual({ width: 300, height: 200 });
  });

  it('splits a data URL', () => {
    expect(splitDataUrl('data:image/webp;base64,AAAA')).toEqual({
      mimeType: 'image/webp',
      data: 'AAAA',
    });
    expect(splitDataUrl('nonsense')).toEqual({ mimeType: '', data: '' });
  });
});
