/**
 * Mixpanel: a second destination for the same analytics events and screen views that go to
 * Firebase. It is on only when the build has a Mixpanel project token. It runs in Mixpanel's
 * JavaScript mode, so it needs no native code: events wait in AsyncStorage and go out in batches.
 */
import type * as MixpanelModule from 'mixpanel-react-native';

/** Warning A2, logged at most once per app session; detail: `init`, or the event name. */
export const MIXPANEL_FAILED_WARNING =
  'A Mixpanel call failed, so Mixpanel is off for the rest of this session; Firebase Analytics is not affected.';

/** Warning A4, logged at most once per app session; detail: the number of unsent events. */
export const MIXPANEL_QUEUE_FULL_WARNING =
  'Mixpanel has too many unsent events (the phone is probably offline), so new events skip Mixpanel until they are sent; Firebase Analytics is not affected.';

/**
 * The most unsent events Mixpanel may hold. In JavaScript mode its queue has no limit: it keeps
 * every unsent event in memory, rewrites the whole queue to AsyncStorage on each new one, and
 * reloads it at the next launch. 500 events are about 80 levels played offline.
 */
export const MAX_QUEUED_MIXPANEL_EVENTS = 500;

/** When the queue can't be read, the most events one app session sends to Mixpanel. */
export const MAX_MIXPANEL_EVENTS_PER_SESSION = 2000;

/** Warning A3, logged once at app start; detail: the region as set. */
export const MIXPANEL_REGION_WARNING =
  'EXPO_PUBLIC_MIXPANEL_REGION must be us, eu or in (the Mixpanel project data residency), so Mixpanel is off.';

/** Mixpanel's ingestion servers by data residency. The region must match the Mixpanel project's. */
export const MIXPANEL_SERVER_URLS = {
  us: 'https://api.mixpanel.com',
  eu: 'https://api-eu.mixpanel.com',
  in: 'https://api-in.mixpanel.com',
} as const;

export type MixpanelRegion = keyof typeof MIXPANEL_SERVER_URLS;

/** The raw Mixpanel environment variables the app reads, by variable name. */
export type MixpanelEnv = Readonly<{
  EXPO_PUBLIC_MIXPANEL_TOKEN: string | undefined;
  EXPO_PUBLIC_MIXPANEL_REGION: string | undefined;
}>;

export type MixpanelConfig = Readonly<{ token: string; serverUrl: string }>;

type Warn = (message: string, detail: string) => void;

type MixpanelProperties = Readonly<Record<string, string | number>>;

/** The part of the Mixpanel client the sink uses. */
export type MixpanelClient = {
  init(
    optOutTrackingDefault: boolean,
    superProperties: MixpanelProperties,
    serverURL: string,
  ): Promise<void>;
  track(eventName: string, properties: MixpanelProperties): void;
  /** How many events Mixpanel holds unsent, or null when that can't be read. */
  queuedEventCount(): number | null;
};

export type MixpanelSink = {
  /** Sends one event in the background. It returns at once and never throws. */
  track(name: string, properties: MixpanelProperties): void;
};

/**
 * Reads the Mixpanel environment variables. Expo inlines `EXPO_PUBLIC_` values at bundle time only
 * for static dot-notation reads, so each one is spelled out.
 */
export function readMixpanelEnv(): MixpanelEnv {
  return {
    EXPO_PUBLIC_MIXPANEL_TOKEN: process.env.EXPO_PUBLIC_MIXPANEL_TOKEN,
    EXPO_PUBLIC_MIXPANEL_REGION: process.env.EXPO_PUBLIC_MIXPANEL_REGION,
  };
}

function isRegion(value: string): value is MixpanelRegion {
  return value === 'us' || value === 'eu' || value === 'in';
}

/**
 * The Mixpanel config for `env`, or null (Mixpanel off) when the token is missing or blank. The
 * region defaults to `us`; any other value than `us`, `eu` or `in` warns A3 and turns Mixpanel off,
 * so events never go to a server outside the project's data residency.
 */
export function resolveMixpanelConfig(env: MixpanelEnv, warn: Warn): MixpanelConfig | null {
  const token = env.EXPO_PUBLIC_MIXPANEL_TOKEN?.trim() ?? '';
  if (token === '') {
    return null;
  }
  const rawRegion = env.EXPO_PUBLIC_MIXPANEL_REGION?.trim() ?? '';
  const region = rawRegion === '' ? 'us' : rawRegion.toLowerCase();
  if (!isRegion(region)) {
    try {
      warn(MIXPANEL_REGION_WARNING, rawRegion);
    } catch {
      // A failing logger must not reach the caller.
    }
    return null;
  }
  return { token, serverUrl: MIXPANEL_SERVER_URLS[region] };
}

export type MixpanelSinkDeps = {
  config: MixpanelConfig;
  createClient: (token: string) => MixpanelClient;
  /** Sent with every event, such as the app version. */
  superProperties: MixpanelProperties;
  warn: Warn;
};

/**
 * Makes the Mixpanel sink. The client is made and initialised on the first event; events sent
 * meanwhile wait for it and go out in order. Any failure (making the client, initialising it or
 * sending an event) warns A2 once and turns Mixpanel off for the session. While Mixpanel holds
 * `MAX_QUEUED_MIXPANEL_EVENTS` unsent events, new events skip it (warning A4 once), so an offline
 * session can't grow its queue without limit. No user ID is ever set: Mixpanel identifies the
 * install by its own random ID.
 */
export function createMixpanelSink({
  config,
  createClient,
  superProperties,
  warn,
}: MixpanelSinkDeps): MixpanelSink {
  /** The initialised client, or null once initialising has failed. */
  let ready: Promise<MixpanelClient | null> | null = null;
  let isOff = false;
  let sentThisSession = 0;
  let hasWarnedQueueFull = false;

  function turnOff(detail: string) {
    if (isOff) {
      return;
    }
    isOff = true;
    try {
      warn(MIXPANEL_FAILED_WARNING, detail);
    } catch {
      // A failing logger must not reach the caller.
    }
  }

  function start(): Promise<MixpanelClient | null> {
    const client = createClient(config.token);
    return client.init(false, { ...superProperties }, config.serverUrl).then(
      () => client,
      () => {
        turnOff('init');
        return null;
      },
    );
  }

  /** Whether Mixpanel already holds as many unsent events as it may (warning A4 once if so). */
  function isQueueFull(client: MixpanelClient): boolean {
    const queued = client.queuedEventCount();
    const isFull =
      queued === null
        ? sentThisSession >= MAX_MIXPANEL_EVENTS_PER_SESSION
        : queued >= MAX_QUEUED_MIXPANEL_EVENTS;
    if (isFull && !hasWarnedQueueFull) {
      hasWarnedQueueFull = true;
      try {
        warn(MIXPANEL_QUEUE_FULL_WARNING, String(queued ?? sentThisSession));
      } catch {
        // A failing logger must not reach the caller.
      }
    }
    return isFull;
  }

  function send(client: MixpanelClient | null, name: string, properties: MixpanelProperties) {
    if (client === null || isOff) {
      return;
    }
    try {
      if (isQueueFull(client)) {
        return;
      }
      client.track(name, properties);
      sentThisSession += 1;
    } catch {
      turnOff(name);
    }
  }

  return {
    track(name, properties) {
      if (isOff) {
        return;
      }
      try {
        ready ??= start();
      } catch {
        turnOff('init');
        return;
      }
      const copy = { ...properties };
      ready.then((client) => send(client, name, copy)).catch(() => undefined);
    },
  };
}

/** The part of the package's JavaScript-mode queue manager the queue count reads. */
type MixpanelQueueModule = {
  MixpanelQueueManager: { getQueue(token: string, type: string): readonly unknown[] };
};
type MixpanelConstantsModule = { MixpanelType: { EVENTS: string } };

/**
 * Reads how many events the package's JavaScript mode holds unsent for `token`. The package keeps
 * that queue in a module of its own (version 4.1, no `exports` map), which the client shares; if
 * the module or its shape ever changes, the count is null and the sink falls back to a per-session
 * limit.
 */
export function createQueuedEventCounter(token: string): () => number | null {
  try {
    /* eslint-disable @typescript-eslint/no-require-imports -- internal modules, loaded only with a token */
    const { MixpanelQueueManager } =
      require('mixpanel-react-native/javascript/mixpanel-queue') as MixpanelQueueModule;
    const { MixpanelType } =
      require('mixpanel-react-native/javascript/mixpanel-constants') as MixpanelConstantsModule;
    /* eslint-enable @typescript-eslint/no-require-imports */
    return () => {
      try {
        const queue = MixpanelQueueManager.getQueue(token, MixpanelType.EVENTS);
        return Array.isArray(queue) ? queue.length : null;
      } catch {
        return null;
      }
    };
  } catch {
    return () => null;
  }
}

/**
 * Makes the real client in JavaScript mode (`useNative` false), with automatic events off. The
 * package loads only here, so nothing evaluates it in a build without a token.
 */
export function createMixpanelClient(token: string): MixpanelClient {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily, only when a token is set
  const { Mixpanel } = require('mixpanel-react-native') as typeof MixpanelModule;
  const mixpanel = new Mixpanel(token, false, false);
  return {
    init: (optOutTrackingDefault, superProperties, serverURL) =>
      mixpanel.init(optOutTrackingDefault, superProperties, serverURL),
    track: (eventName, properties) => mixpanel.track(eventName, properties),
    queuedEventCount: createQueuedEventCounter(token),
  };
}
