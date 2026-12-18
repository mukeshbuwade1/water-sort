import {
  createMixpanelClient,
  createMixpanelSink,
  MIXPANEL_FAILED_WARNING,
  MIXPANEL_REGION_WARNING,
  MIXPANEL_SERVER_URLS,
  type MixpanelClient,
  type MixpanelConfig,
  readMixpanelEnv,
  resolveMixpanelConfig,
} from '@/analytics/mixpanel';

jest.mock('mixpanel-react-native', () => ({
  Mixpanel: jest.fn().mockImplementation(() => ({
    init: jest.fn(() => Promise.resolve()),
    track: jest.fn(),
  })),
}));

const CONFIG: MixpanelConfig = { token: 'tok', serverUrl: MIXPANEL_SERVER_URLS.us };

type FakeClient = MixpanelClient & {
  init: jest.Mock<Promise<void>, Parameters<MixpanelClient['init']>>;
  track: jest.Mock<void, Parameters<MixpanelClient['track']>>;
  queuedEventCount: jest.Mock<number | null, []>;
};

function fakeClient(init: () => Promise<void> = () => Promise.resolve()): FakeClient {
  return {
    init: jest.fn<Promise<void>, Parameters<MixpanelClient['init']>>(init),
    track: jest.fn<void, Parameters<MixpanelClient['track']>>(),
    queuedEventCount: jest.fn<number | null, []>(() => 0),
  };
}

/** Lets pending promise callbacks run. */
async function flush(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

function makeSink(client: FakeClient | (() => FakeClient)) {
  const createClient = jest.fn(typeof client === 'function' ? client : () => client);
  const warn = jest.fn();
  const sink = createMixpanelSink({
    config: CONFIG,
    createClient,
    superProperties: { $app_version_string: '1.0.0' },
    warn,
  });
  return { sink, createClient, warn };
}

describe('resolveMixpanelConfig', () => {
  const env = (token?: string, region?: string) => ({
    EXPO_PUBLIC_MIXPANEL_TOKEN: token,
    EXPO_PUBLIC_MIXPANEL_REGION: region,
  });

  it.each([undefined, '', '   '])('is off without a token (%p)', (token) => {
    const warn = jest.fn();
    expect(resolveMixpanelConfig(env(token, 'eu'), warn)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('defaults to the US server and trims the token', () => {
    expect(resolveMixpanelConfig(env(' tok '), jest.fn())).toEqual({
      token: 'tok',
      serverUrl: 'https://api.mixpanel.com',
    });
    expect(resolveMixpanelConfig(env('tok', '  '), jest.fn())?.serverUrl).toBe(
      'https://api.mixpanel.com',
    );
  });

  it.each([
    ['us', 'https://api.mixpanel.com'],
    ['EU', 'https://api-eu.mixpanel.com'],
    [' in ', 'https://api-in.mixpanel.com'],
  ])('maps region %p to its server', (region, serverUrl) => {
    expect(resolveMixpanelConfig(env('tok', region), jest.fn())?.serverUrl).toBe(serverUrl);
  });

  it.each(['uk', 'toString', 'https://api-eu.mixpanel.com'])(
    'is off and warns A3 for region %p',
    (region) => {
      const warn = jest.fn();
      expect(resolveMixpanelConfig(env('tok', region), warn)).toBeNull();
      expect(warn).toHaveBeenCalledWith(MIXPANEL_REGION_WARNING, region);
    },
  );

  it('never throws when the logger throws', () => {
    const warn = jest.fn(() => {
      throw new Error('logger down');
    });
    expect(resolveMixpanelConfig(env('tok', 'mars'), warn)).toBeNull();
  });
});

describe('readMixpanelEnv', () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it('reads both variables', () => {
    process.env.EXPO_PUBLIC_MIXPANEL_TOKEN = 'abc';
    process.env.EXPO_PUBLIC_MIXPANEL_REGION = 'eu';
    expect(readMixpanelEnv()).toEqual({
      EXPO_PUBLIC_MIXPANEL_TOKEN: 'abc',
      EXPO_PUBLIC_MIXPANEL_REGION: 'eu',
    });
  });
});

describe('createMixpanelSink', () => {
  it('makes no client until the first event', () => {
    const { createClient } = makeSink(fakeClient());
    expect(createClient).not.toHaveBeenCalled();
  });

  it('initialises once with opt-out off, the super properties and the server, then tracks', async () => {
    const client = fakeClient();
    const { sink, createClient, warn } = makeSink(client);
    sink.track('level_start', { level: 1, tier: 'easy' });
    sink.track('out_of_hearts', {});
    await flush();
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith('tok');
    expect(client.init).toHaveBeenCalledTimes(1);
    expect(client.init).toHaveBeenCalledWith(
      false,
      { $app_version_string: '1.0.0' },
      'https://api.mixpanel.com',
    );
    expect(client.track.mock.calls).toEqual([
      ['level_start', { level: 1, tier: 'easy' }],
      ['out_of_hearts', {}],
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('holds events until init finishes, keeping their order', async () => {
    let finishInit: () => void = () => undefined;
    const client = fakeClient(
      () =>
        new Promise<void>((resolve) => {
          finishInit = resolve;
        }),
    );
    const { sink } = makeSink(client);
    sink.track('a', {});
    sink.track('b', { n: 2 });
    await flush();
    expect(client.track).not.toHaveBeenCalled();
    finishInit();
    await flush();
    expect(client.track.mock.calls.map(([name]) => name)).toEqual(['a', 'b']);
  });

  it('sends a copy of the properties', async () => {
    const client = fakeClient();
    const { sink } = makeSink(client);
    const params = { level: 3 };
    sink.track('level_fail', params);
    await flush();
    expect(client.track.mock.calls[0][1]).toEqual(params);
    expect(client.track.mock.calls[0][1]).not.toBe(params);
  });

  it('turns off and warns A2 once with init when making the client throws', async () => {
    const { sink, createClient, warn } = makeSink(() => {
      throw new Error('no storage');
    });
    expect(() => sink.track('a', {})).not.toThrow();
    sink.track('b', {});
    await flush();
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(MIXPANEL_FAILED_WARNING, 'init');
  });

  it('turns off and warns A2 once with init when init rejects', async () => {
    const client = fakeClient(() => Promise.reject(new Error('storage failed')));
    const { sink, warn } = makeSink(client);
    sink.track('a', {});
    sink.track('b', {});
    await flush();
    sink.track('c', {});
    await flush();
    expect(client.track).not.toHaveBeenCalled();
    expect(client.init).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(MIXPANEL_FAILED_WARNING, 'init');
  });

  it('turns off and warns A2 once with the event name when track throws', async () => {
    const client = fakeClient();
    client.track.mockImplementation(() => {
      throw new Error('invalid');
    });
    const { sink, warn } = makeSink(client);
    sink.track('coin_spend', { item: 'undo', amount: 10 });
    sink.track('hearts_refill', {});
    await flush();
    sink.track('sign_out', {});
    await flush();
    expect(client.track).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(MIXPANEL_FAILED_WARNING, 'coin_spend');
  });

  it('never throws when the logger throws', async () => {
    const client = fakeClient(() => Promise.reject(new Error('down')));
    const createClient = () => client;
    const sink = createMixpanelSink({
      config: CONFIG,
      createClient,
      superProperties: {},
      warn: () => {
        throw new Error('logger down');
      },
    });
    expect(() => sink.track('a', {})).not.toThrow();
    await flush();
  });
});

describe('createMixpanelClient', () => {
  it('uses JavaScript mode with automatic events off', () => {
    const { Mixpanel } = jest.requireMock<{ Mixpanel: jest.Mock }>('mixpanel-react-native');
    createMixpanelClient('tok');
    expect(Mixpanel).toHaveBeenCalledWith('tok', false, false);
  });

  it('forwards init and track to the package', async () => {
    const { Mixpanel } = jest.requireMock<{ Mixpanel: jest.Mock }>('mixpanel-react-native');
    const client = createMixpanelClient('tok');
    const instance = Mixpanel.mock.results.at(-1)?.value as { init: jest.Mock; track: jest.Mock };
    await client.init(false, { v: '1' }, 'https://api.mixpanel.com');
    client.track('a', { n: 1 });
    expect(instance.init).toHaveBeenCalledWith(false, { v: '1' }, 'https://api.mixpanel.com');
    expect(instance.track).toHaveBeenCalledWith('a', { n: 1 });
  });
});
