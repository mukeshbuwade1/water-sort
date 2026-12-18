import {
  createMixpanelSink,
  createQueuedEventCounter,
  MAX_MIXPANEL_EVENTS_PER_SESSION,
  MAX_QUEUED_MIXPANEL_EVENTS,
  MIXPANEL_FAILED_WARNING,
  MIXPANEL_QUEUE_FULL_WARNING,
  MIXPANEL_SERVER_URLS,
  type MixpanelClient,
} from '@/analytics/mixpanel';

/** Mixpanel's JavaScript mode keeps unsent events in an unbounded queue; the sink limits it. */

jest.mock('mixpanel-react-native/javascript/mixpanel-queue', () => ({
  MixpanelQueueManager: { getQueue: jest.fn(() => []) },
}));

jest.mock('mixpanel-react-native/javascript/mixpanel-constants', () => ({
  MixpanelType: { EVENTS: '/track/' },
}));

type FakeClient = MixpanelClient & {
  track: jest.Mock<void, Parameters<MixpanelClient['track']>>;
  queuedEventCount: jest.Mock<number | null, []>;
};

function fakeClient(): FakeClient {
  return {
    init: jest.fn(() => Promise.resolve()),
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

function makeSink(client: FakeClient) {
  const warn = jest.fn();
  const sink = createMixpanelSink({
    config: { token: 'tok', serverUrl: MIXPANEL_SERVER_URLS.us },
    createClient: () => client,
    superProperties: {},
    warn,
  });
  return { sink, warn };
}

describe('createMixpanelSink: the unsent-event limit', () => {
  it('skips events while Mixpanel holds the most unsent events, warning A4 once', async () => {
    const client = fakeClient();
    const { sink, warn } = makeSink(client);
    client.queuedEventCount.mockReturnValue(MAX_QUEUED_MIXPANEL_EVENTS - 1);
    sink.track('level_start', { level: 1 });
    await flush();
    client.queuedEventCount.mockReturnValue(MAX_QUEUED_MIXPANEL_EVENTS);
    sink.track('level_complete', { level: 1 });
    sink.track('level_start', { level: 2 });
    await flush();
    expect(client.track.mock.calls).toEqual([['level_start', { level: 1 }]]);
    expect(warn.mock.calls).toEqual([[MIXPANEL_QUEUE_FULL_WARNING, '500']]);
  });

  it('sends again once the queue has gone out, without warning again', async () => {
    const client = fakeClient();
    const { sink, warn } = makeSink(client);
    client.queuedEventCount.mockReturnValue(MAX_QUEUED_MIXPANEL_EVENTS);
    sink.track('a', {});
    await flush();
    client.queuedEventCount.mockReturnValue(0);
    sink.track('b', {});
    await flush();
    client.queuedEventCount.mockReturnValue(MAX_QUEUED_MIXPANEL_EVENTS + 3);
    sink.track('c', {});
    await flush();
    expect(client.track.mock.calls).toEqual([['b', {}]]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('caps each session when the queue cannot be read', async () => {
    const client = fakeClient();
    client.queuedEventCount.mockReturnValue(null);
    const { sink, warn } = makeSink(client);
    for (let index = 0; index < MAX_MIXPANEL_EVENTS_PER_SESSION + 2; index += 1) {
      sink.track('e', { index });
    }
    await flush();
    expect(client.track).toHaveBeenCalledTimes(MAX_MIXPANEL_EVENTS_PER_SESSION);
    expect(warn.mock.calls).toEqual([
      [MIXPANEL_QUEUE_FULL_WARNING, String(MAX_MIXPANEL_EVENTS_PER_SESSION)],
    ]);
  });

  it('turns off (A2) rather than throwing when reading the queue throws', async () => {
    const client = fakeClient();
    client.queuedEventCount.mockImplementation(() => {
      throw new Error('boom');
    });
    const { sink, warn } = makeSink(client);
    expect(() => sink.track('a', {})).not.toThrow();
    await flush();
    expect(client.track).not.toHaveBeenCalled();
    expect(warn.mock.calls).toEqual([[MIXPANEL_FAILED_WARNING, 'a']]);
  });
});

describe('createQueuedEventCounter', () => {
  const queue = jest.requireMock<{
    MixpanelQueueManager: { getQueue: jest.Mock };
  }>('mixpanel-react-native/javascript/mixpanel-queue');

  it("counts the token's unsent events from the package's queue", () => {
    queue.MixpanelQueueManager.getQueue.mockReturnValue([{}, {}, {}]);
    expect(createQueuedEventCounter('tok')()).toBe(3);
    expect(queue.MixpanelQueueManager.getQueue).toHaveBeenCalledWith('tok', '/track/');
  });

  it('is null when the queue cannot be read', () => {
    queue.MixpanelQueueManager.getQueue.mockImplementation(() => {
      throw new Error('changed');
    });
    expect(createQueuedEventCounter('tok')()).toBeNull();
    queue.MixpanelQueueManager.getQueue.mockReturnValue('not a list');
    expect(createQueuedEventCounter('tok')()).toBeNull();
  });
});
