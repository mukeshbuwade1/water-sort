import type * as ExpoAudio from 'expo-audio';

import type * as AudioModeModule from '@/audio/audio-mode';
import type * as EffectsModule from '@/audio/effects';
import type * as SourcesModule from '@/audio/sources';
import { createDefaultPlayerData } from '@/player/defaults';
import type * as StoreModule from '@/player/store';
import { type PlayerData } from '@/player/types';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}));

jest.mock('@/player/store', () => ({
  getIsPlayerReady: jest.fn(),
  getPlayerSnapshot: jest.fn(),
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
    volume: 0.5,
    loop: false,
  };
}

function snapshotWithSound(sound: boolean): PlayerData {
  const data = createDefaultPlayerData(0, () => 0);
  return { ...data, settings: { ...data.settings, sound } };
}

type SetupOptions = {
  sound?: boolean;
  isPlayerReady?: boolean;
  /** False leaves the audio mode call pending, so audio is not ready. */
  isAudioReady?: boolean;
  /** `createAudioPlayer` throws on this call (0-based). */
  failingCall?: number;
};

/**
 * Loads fresh audio modules with fake players. Effects load in `SOUND_KINDS` order, so
 * `created[i]` is the player of `SOUND_KINDS[i]` (null where creation threw).
 */
async function setup({
  sound = true,
  isPlayerReady = true,
  isAudioReady = true,
  failingCall,
}: SetupOptions = {}) {
  jest.resetModules();
  const expoAudio = jest.requireMock<typeof ExpoAudio>('expo-audio');
  const store = jest.requireMock<typeof StoreModule>('@/player/store');
  const { SOUND_KINDS } = jest.requireActual<typeof SourcesModule>('@/audio/sources');
  const { configureAudioMode } = jest.requireActual<typeof AudioModeModule>('@/audio/audio-mode');
  const { loadSoundEffects, playSound } =
    jest.requireActual<typeof EffectsModule>('@/audio/effects');

  const created: (FakePlayer | null)[] = [];
  const createAudioPlayer = jest.mocked(expoAudio.createAudioPlayer);
  createAudioPlayer.mockImplementation(() => {
    if (created.length === failingCall) {
      created.push(null);
      throw new Error('load failed');
    }
    const player = createFakePlayer();
    created.push(player);
    return player as unknown as ExpoAudio.AudioPlayer;
  });
  const setAudioModeAsync = jest.mocked(expoAudio.setAudioModeAsync);
  setAudioModeAsync.mockReturnValue(
    isAudioReady ? Promise.resolve() : new Promise<void>(() => undefined),
  );
  jest.mocked(store.getIsPlayerReady).mockReturnValue(isPlayerReady);
  const getPlayerSnapshot = jest.mocked(store.getPlayerSnapshot);
  getPlayerSnapshot.mockReturnValue(snapshotWithSound(sound));

  const configuring = configureAudioMode();
  if (isAudioReady) {
    await configuring;
  }
  loadSoundEffects();

  return {
    SOUND_KINDS,
    created,
    createAudioPlayer,
    setAudioModeAsync,
    configureAudioMode,
    loadSoundEffects,
    playSound,
    setSound: (on: boolean) => getPlayerSnapshot.mockReturnValue(snapshotWithSound(on)),
    playerFor: (kind: (typeof SOUND_KINDS)[number]) => created[SOUND_KINDS.indexOf(kind)],
  };
}

/** Lets pending promise callbacks (the rewind, then the play) run. */
function flushPromises(): Promise<void> {
  return new Promise<void>((resolve) => {
    setImmediate(resolve);
  });
}

function expectNoPlayback(created: (FakePlayer | null)[]) {
  for (const player of created) {
    expect(player?.seekTo).not.toHaveBeenCalled();
    expect(player?.play).not.toHaveBeenCalled();
  }
}

let warn: jest.SpyInstance;

beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  warn.mockRestore();
});

describe('playSound gating', () => {
  it('makes no player call for any kind while Sound is off', async () => {
    const audio = await setup({ sound: false });
    audio.SOUND_KINDS.forEach((kind) => audio.playSound(kind));
    await flushPromises();
    expect(audio.created).toHaveLength(8);
    expectNoPlayback(audio.created);
  });

  it('makes no player call while the player store is not ready', async () => {
    const audio = await setup({ isPlayerReady: false });
    audio.SOUND_KINDS.forEach((kind) => audio.playSound(kind));
    await flushPromises();
    expectNoPlayback(audio.created);
  });

  it('makes no player call while the audio mode has not settled', async () => {
    const audio = await setup({ isAudioReady: false });
    audio.SOUND_KINDS.forEach((kind) => audio.playSound(kind));
    await flushPromises();
    expectNoPlayback(audio.created);
  });

  it('rewinds and then plays only the requested player when Sound is on', async () => {
    const audio = await setup();
    expect(audio.playSound('pour')).toBeUndefined();
    await flushPromises();

    const pour = audio.playerFor('pour');
    expect(pour?.seekTo).toHaveBeenCalledTimes(1);
    expect(pour?.seekTo).toHaveBeenCalledWith(0);
    expect(pour?.play).toHaveBeenCalledTimes(1);
    const [seekOrder] = pour?.seekTo.mock.invocationCallOrder ?? [];
    const [playOrder] = pour?.play.mock.invocationCallOrder ?? [];
    expect(seekOrder).toBeLessThan(playOrder);
    expectNoPlayback(audio.created.filter((player) => player !== pour));
  });

  it('follows the Sound setting at call time, with nothing cached or queued', async () => {
    const audio = await setup();
    const tap = audio.playerFor('tap');

    audio.setSound(false);
    audio.playSound('tap');
    await flushPromises();
    expect(tap?.play).not.toHaveBeenCalled();

    audio.setSound(true);
    audio.playSound('tap');
    await flushPromises();
    expect(tap?.play).toHaveBeenCalledTimes(1);
  });
});

describe('loadSoundEffects', () => {
  it('creates each effect player once, at full volume, however often it is called', async () => {
    const audio = await setup();
    audio.loadSoundEffects();

    expect(audio.createAudioPlayer).toHaveBeenCalledTimes(8);
    for (const player of audio.created) {
      expect(player?.volume).toBe(1);
    }
  });

  it('keeps the other kinds playing when one player cannot be created', async () => {
    const audio = await setup({ failingCall: 1 });

    expect(audio.playerFor('select')).toBeNull();
    expect(() => audio.playSound('select')).not.toThrow();
    audio.playSound('tap');
    audio.playSound('coin');
    await flushPromises();
    expect(audio.playerFor('tap')?.play).toHaveBeenCalledTimes(1);
    expect(audio.playerFor('coin')?.play).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('playSound failures', () => {
  it('does not throw or reject when play throws', async () => {
    const onUnhandled = jest.fn();
    process.on('unhandledRejection', onUnhandled);
    const audio = await setup();
    audio.playerFor('win')?.play.mockImplementation(() => {
      throw new Error('play failed');
    });

    expect(() => audio.playSound('win')).not.toThrow();
    expect(() => audio.playSound('win')).not.toThrow();
    await flushPromises();
    process.off('unhandledRejection', onUnhandled);

    expect(audio.playerFor('win')?.play).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(onUnhandled).not.toHaveBeenCalled();
  });

  it('does not throw when seekTo throws', async () => {
    const audio = await setup();
    audio.playerFor('coin')?.seekTo.mockImplementation(() => {
      throw new Error('seek failed');
    });

    expect(() => audio.playSound('coin')).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('handles a rejected rewind and still plays', async () => {
    const onUnhandled = jest.fn();
    process.on('unhandledRejection', onUnhandled);
    const audio = await setup();
    audio.playerFor('invalid')?.seekTo.mockRejectedValue(new Error('seek failed'));

    expect(audio.playSound('invalid')).toBeUndefined();
    await flushPromises();
    process.off('unhandledRejection', onUnhandled);

    expect(audio.playerFor('invalid')?.play).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(onUnhandled).not.toHaveBeenCalled();
  });
});

describe('configureAudioMode', () => {
  it('sets the ambient, mixing, foreground-only mode exactly once', async () => {
    const audio = await setup();
    await audio.configureAudioMode();

    expect(audio.setAudioModeAsync).toHaveBeenCalledTimes(1);
    expect(audio.setAudioModeAsync).toHaveBeenCalledWith({
      playsInSilentMode: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
    });
  });

  it('marks audio ready even when setting the mode fails', async () => {
    jest.resetModules();
    const expoAudio = jest.requireMock<typeof ExpoAudio>('expo-audio');
    const { configureAudioMode, getIsAudioReady } =
      jest.requireActual<typeof AudioModeModule>('@/audio/audio-mode');
    jest.mocked(expoAudio.setAudioModeAsync).mockRejectedValue(new Error('mode failed'));

    expect(getIsAudioReady()).toBe(false);
    await expect(configureAudioMode()).resolves.toBeUndefined();
    expect(getIsAudioReady()).toBe(true);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
