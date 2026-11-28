import { canPlayEffect, shouldPlayMusic } from '@/audio/gate';

describe('canPlayEffect (Table G)', () => {
  it.each<[boolean, boolean, boolean, boolean]>([
    [true, true, true, true],
    [true, false, true, false],
    [false, true, true, false],
    [true, true, false, false],
    [false, false, false, false],
  ])(
    'isPlayerReady %p, sound %p, isAudioReady %p: %p',
    (isPlayerReady, sound, isAudioReady, expected) => {
      expect(canPlayEffect({ isPlayerReady, sound, isAudioReady })).toBe(expected);
    },
  );
});

describe('shouldPlayMusic (Table G)', () => {
  const noAd = { isFullScreenAdShowing: false };

  it.each([
    { isPlayerReady: true, music: true, isAppActive: true, isAudioReady: true, expected: true },
    { isPlayerReady: true, music: false, isAppActive: true, isAudioReady: true, expected: false },
    { isPlayerReady: false, music: true, isAppActive: true, isAudioReady: true, expected: false },
    { isPlayerReady: true, music: true, isAppActive: false, isAudioReady: true, expected: false },
    { isPlayerReady: true, music: true, isAppActive: true, isAudioReady: false, expected: false },
    {
      isPlayerReady: false,
      music: false,
      isAppActive: false,
      isAudioReady: false,
      expected: false,
    },
  ])(
    'isPlayerReady $isPlayerReady, music $music, isAppActive $isAppActive, isAudioReady $isAudioReady: $expected',
    ({ expected, ...input }) => {
      expect(shouldPlayMusic({ ...input, ...noAd })).toBe(expected);
    },
  );

  it('is false while a full-screen ad shows, even when every other input is true (T11)', () => {
    expect(
      shouldPlayMusic({
        isPlayerReady: true,
        music: true,
        isAppActive: true,
        isAudioReady: true,
        isFullScreenAdShowing: true,
      }),
    ).toBe(false);
  });
});
