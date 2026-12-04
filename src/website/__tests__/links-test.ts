import { MAX_DETAIL_LENGTH, WEBSITE_ORIGIN, websiteUrl } from '@/website/links';

describe('websiteUrl', () => {
  it('links the privacy policy and terms with no details', () => {
    expect(websiteUrl('privacy', { pid: 'abc1234567', screen: 'settings' })).toBe(
      `${WEBSITE_ORIGIN}/privacy`,
    );
    expect(websiteUrl('terms')).toBe(`${WEBSITE_ORIGIN}/terms`);
  });

  it('puts details after #, in the website’s key order, URL-encoded', () => {
    expect(
      websiteUrl('report-bug', {
        screen: 'settings',
        level: 12,
        device: 'Pixel 8',
        os: 'android',
        pid: 'abc1234567',
      }),
    ).toBe(
      `${WEBSITE_ORIGIN}/report-bug#pid=abc1234567&os=android&device=Pixel%208&level=12&screen=settings`,
    );
  });

  it('leaves out empty, null and missing details, and the # when none are left', () => {
    expect(websiteUrl('feedback', { pid: null, device: '  ', locale: 'en-IN' })).toBe(
      `${WEBSITE_ORIGIN}/feedback#locale=en-IN`,
    );
    expect(websiteUrl('delete-account', { pid: null })).toBe(`${WEBSITE_ORIGIN}/delete-account`);
  });

  it('cuts each detail to the website’s limit before encoding', () => {
    const url = websiteUrl('feedback', { device: 'x'.repeat(150) });
    expect(url).toBe(`${WEBSITE_ORIGIN}/feedback#device=${'x'.repeat(MAX_DETAIL_LENGTH)}`);
  });
});
