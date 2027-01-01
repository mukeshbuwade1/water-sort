/**
 * The reminders controller's test harness: every module it talks to, mocked, and a fresh module per
 * test, as a new app launch. Importing this file registers the mocks.
 */
import type * as RemindersModule from '@/reminders/reminders';
import { type NativeReminders, type ReminderPermission, type ReminderTap } from '@/reminders/types';

export type StorageMock = { getItem: jest.Mock; setItem: jest.Mock };

export type FakeNative = {
  [K in keyof NativeReminders]: jest.Mock;
} & {
  permission: ReminderPermission;
  /** What Android's prompt answers; the current permission when unset. */
  answer: ReminderPermission | null;
  tap: ((tap: ReminderTap) => void) | null;
};

export const mock = {
  native: null as FakeNative | null,
  appActive: null as ((isActive: boolean) => void) | null,
  level: 42,
  settings: { remindersOn: 1, reminderHour: 19 },
  logEvent: jest.fn(),
  openSettings: jest.fn(() => Promise.resolve()),
};

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
jest.mock('react-native', () => ({ Linking: { openSettings: () => mock.openSettings() } }));
jest.mock('@/analytics/analytics', () => ({
  logEvent: (...args: unknown[]) => mock.logEvent(...args),
}));
jest.mock('@/player/store', () => ({ getPlayerSnapshot: () => ({ currentLevel: mock.level }) }));
jest.mock('@/remote-settings', () => ({ getRemoteSettings: () => mock.settings }));
jest.mock('@/reminders/load-notifications', () => ({ loadNotifications: () => mock.native }));
jest.mock('@/utils/app-active', () => ({
  subscribeAppActive: (listener: (isActive: boolean) => void) => {
    mock.appActive = listener;
    return () => undefined;
  },
}));

export const GRANTED: ReminderPermission = { granted: true, canAskAgain: true };
export const NOT_ASKED: ReminderPermission = { granted: false, canAskAgain: true };
export const BLOCKED: ReminderPermission = { granted: false, canAskAgain: false };
export const IDS = ['comeback-day-1', 'comeback-day-3', 'comeback-day-7'];

// Monday 4 January 2027, 10:00 on the test clock.
export const MONDAY_10 = new Date(2027, 0, 4, 10).getTime();

export function storage(): StorageMock {
  return jest.requireMock<{ default: StorageMock }>('@react-native-async-storage/async-storage')
    .default;
}

export function fakeNative(permission: ReminderPermission): FakeNative {
  const fake: FakeNative = {
    permission,
    answer: null,
    tap: null,
    getPermission: jest.fn(() => Promise.resolve(fake.permission)),
    requestPermission: jest.fn(() => {
      fake.permission = fake.answer ?? fake.permission;
      return Promise.resolve(fake.permission);
    }),
    schedule: jest.fn(() => Promise.resolve()),
    cancel: jest.fn(() => Promise.resolve()),
    dismissShown: jest.fn(() => Promise.resolve()),
    subscribeTaps: jest.fn((listener: (tap: ReminderTap) => void) => {
      fake.tap = listener;
      return () => undefined;
    }),
  };
  return fake;
}

export function native(): FakeNative {
  if (mock.native === null) {
    throw new Error('no fake native module');
  }
  return mock.native;
}

/** Lets every queued promise settle. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** A fresh module, as a new app launch, with this permission and stored choice. */
export function launch(
  permission: ReminderPermission | null,
  stored: string | null = null,
): typeof RemindersModule {
  jest.resetModules();
  mock.native = permission === null ? null : fakeNative(permission);
  mock.appActive = null;
  storage().getItem.mockResolvedValue(stored);
  storage().setItem.mockResolvedValue(undefined);
  return jest.requireActual<typeof RemindersModule>('@/reminders/reminders');
}

export async function started(
  permission: ReminderPermission | null,
  stored: string | null = null,
): Promise<typeof RemindersModule> {
  const reminders = launch(permission, stored);
  reminders.startReminders();
  await settle();
  return reminders;
}

export function lastStored(): unknown {
  const calls = storage().setItem.mock.calls;
  const last = calls.at(-1);
  return last === undefined ? undefined : JSON.parse(String(last[1]));
}

export function scheduledAt(): number[] {
  const requests = native().schedule.mock.calls.at(-1)?.[0] as readonly { at: number }[];
  return requests.map((request) => request.at);
}

/** Fresh mocks before each test: Monday 10:00, level 42, reminders on at 7 pm. */
export function setUpRemindersHarness(): void {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(MONDAY_10);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mock.level = 42;
    mock.settings = { remindersOn: 1, reminderHour: 19 };
    mock.logEvent.mockClear();
    mock.openSettings.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });
}
