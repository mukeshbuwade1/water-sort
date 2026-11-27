import type * as ExpoAudio from 'expo-audio';

import type * as ConstantsModule from '@/audio/constants';
import type * as MusicModule from '@/audio/music';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}));

type FakePlayer = {
  play: jest.Mock<void, []>;
  pause: jest.Mock<void, []>;
  seekTo: jest.Mock<Promise<void>, [number]>;
  volume: number;
  loop: boolean;
};

function createFakePlayer(): FakePlayer {
  return {
    play: jest.fn<void, []>(),
    pause: jest.fn<void, []>(),
    seekTo: jest.fn<Promise<void>, [number]>(() => Promise.resolve()),
    volume: 1,
    loop: false,
  };
}

/** A fake player whose `play` always throws. */
function createThrowingPlayer(): ExpoAudio.AudioPlayer {
  const player = createFakePlayer();
  player.play.mockImplementation(() => {
    throw new Error('play failed');
  });
  return player as unknown as ExpoAudio.AudioPlayer;
}

/** Loads a fresh music module whose `createAudioPlayer` hands out fake players. */
function setup() {
  jest.resetModules();
  const expoAudio = jest.requireMock<typeof ExpoAudio>('expo-audio');
  const { setMusicPlaying } = jest.requireActual<typeof MusicModule>('@/audio/music');
  const { MUSIC_VOLUME } = jest.requireActual<typeof ConstantsModule>('@/audio/constants');

  const created: FakePlayer[] = [];
  const createAudioPlayer = jest.mocked(expoAudio.createAudioPlayer);
  createAudioPlayer.mockImplementation(() => {
    const player = createFakePlayer();
    created.push(player);
    return player as unknown as ExpoAudio.AudioPlayer;
  });

  return { setMusicPlaying, MUSIC_VOLUME, created, createAudioPlayer };
}

let warn: jest.SpyInstance;

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  warn.mockRestore();
});

describe('setMusicPlaying', () => {
  it('creates nothing and plays nothing while music is never wanted', () => {
    const music = setup();
    music.setMusicPlaying(false);
    music.setMusicPlaying(false);

    expect(music.createAudioPlayer).not.toHaveBeenCalled();
    expect(music.created).toHaveLength(0);
  });

  it('creates one looping player at the music volume and plays it when wanted', () => {
    const music = setup();
    music.setMusicPlaying(true);

    expect(music.createAudioPlayer).toHaveBeenCalledTimes(1);
    const [player] = music.created;
    expect(player.loop).toBe(true);
    expect(player.volume).toBe(music.MUSIC_VOLUME);
    expect(music.MUSIC_VOLUME).toBeGreaterThanOrEqual(0.2);
    expect(music.MUSIC_VOLUME).toBeLessThanOrEqual(0.5);
    expect(player.play).toHaveBeenCalledTimes(1);
  });

  it('pauses when no longer wanted', () => {
    const music = setup();
    music.setMusicPlaying(true);
    music.setMusicPlaying(false);

    const [player] = music.created;
    expect(player.pause).toHaveBeenCalledTimes(1);
  });

  it('plays the same player again when wanted again', () => {
    const music = setup();
    music.setMusicPlaying(true);
    music.setMusicPlaying(false);
    music.setMusicPlaying(true);

    expect(music.createAudioPlayer).toHaveBeenCalledTimes(1);
    expect(music.created[0].play).toHaveBeenCalledTimes(2);
  });

  it('does not throw when play throws', () => {
    const music = setup();
    music.createAudioPlayer.mockImplementation(createThrowingPlayer);

    expect(() => music.setMusicPlaying(true)).not.toThrow();
    expect(() => music.setMusicPlaying(true)).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('does not throw, or retry, when the player cannot be created', () => {
    const music = setup();
    music.createAudioPlayer.mockImplementation(() => {
      throw new Error('load failed');
    });

    expect(() => music.setMusicPlaying(true)).not.toThrow();
    expect(() => music.setMusicPlaying(false)).not.toThrow();
    expect(() => music.setMusicPlaying(true)).not.toThrow();
    expect(music.createAudioPlayer).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
