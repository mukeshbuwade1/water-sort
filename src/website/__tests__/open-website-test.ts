import * as WebBrowser from 'expo-web-browser';

import { WEBSITE_ORIGIN } from '@/website/links';
import { openWebsitePage } from '@/website/open-website';

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));
jest.mock('expo-device', () => ({ osVersion: '16', modelName: 'Pixel 8' }));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '1.0.0' } },
}));

const auth = { status: 'signedIn', uid: 'Player1234567' } as { status: string; uid: string | null };
jest.mock('@/firebase', () => ({ getAuthUserSnapshot: () => auth }));
jest.mock('@/player/store', () => ({ getPlayerSnapshot: () => ({ currentLevel: 42 }) }));

const openBrowser = jest.mocked(WebBrowser.openBrowserAsync);

/** The URL the browser was asked to open, last call. */
function openedUrl(): string {
  return String(openBrowser.mock.calls.at(-1)?.[0]);
}

beforeEach(() => {
  openBrowser.mockReset();
  openBrowser.mockResolvedValue({ type: 'dismiss' } as WebBrowser.WebBrowserResult);
  auth.status = 'signedIn';
  auth.uid = 'Player1234567';
});

describe('openWebsitePage', () => {
  it('opens a bug report with the app, phone, level, player and screen', async () => {
    await expect(openWebsitePage('report-bug', 'settings')).resolves.toBe(true);
    const url = openedUrl();
    expect(
      url.startsWith(`${WEBSITE_ORIGIN}/report-bug#pid=Player1234567&appVersion=1.0.0&os=`),
    ).toBe(true);
    expect(url).toContain('&osVersion=16&device=Pixel%208');
    expect(url).toContain('&level=42&screen=settings');
  });

  it('opens the privacy policy and terms with no details', async () => {
    await openWebsitePage('privacy', 'profile');
    expect(openedUrl()).toBe(`${WEBSITE_ORIGIN}/privacy`);
    await openWebsitePage('terms', 'profile');
    expect(openedUrl()).toBe(`${WEBSITE_ORIGIN}/terms`);
  });

  it('gives the delete page only the player ID and the screen', async () => {
    await openWebsitePage('delete-account', 'profile');
    expect(openedUrl()).toBe(`${WEBSITE_ORIGIN}/delete-account#pid=Player1234567&screen=profile`);
  });

  it('leaves the player ID out while nobody is signed in', async () => {
    auth.status = 'signingIn';
    auth.uid = null;
    await openWebsitePage('delete-account', 'profile');
    expect(openedUrl()).toBe(`${WEBSITE_ORIGIN}/delete-account#screen=profile`);
  });

  it('resolves false, never rejecting, when the browser cannot open', async () => {
    openBrowser.mockRejectedValueOnce(new Error('no browser'));
    await expect(openWebsitePage('feedback', 'settings')).resolves.toBe(false);
  });
});
