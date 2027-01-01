import {
  loadNotifications,
  REMINDER_CHANNEL_DESCRIPTION,
  REMINDER_CHANNEL_ID,
  REMINDER_CHANNEL_NAME,
} from '@/reminders/load-notifications.android';
import { type NativeReminders, type ReminderRequest } from '@/reminders/types';

type Response = {
  actionIdentifier: string;
  notification: { date: number; request: { identifier: string; content: { data: unknown } } };
};

const DEFAULT_ACTION = 'expo.modules.notifications.actions.DEFAULT';

const mockLib = {
  responseListener: null as ((response: Response) => void) | null,
  lastResponse: null as Response | null,
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn((_id: string, _channel: unknown) => Promise.resolve(null)),
  scheduleNotificationAsync: jest.fn((request: { identifier: string }) =>
    Promise.resolve(request.identifier),
  ),
  cancelScheduledNotificationAsync: jest.fn((_id: string) => Promise.resolve()),
  dismissAllNotificationsAsync: jest.fn(() => Promise.resolve()),
  remove: jest.fn(),
};

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  getPermissionsAsync: () => mockLib.getPermissionsAsync(),
  requestPermissionsAsync: () => mockLib.requestPermissionsAsync(),
  setNotificationChannelAsync: (id: string, channel: unknown) =>
    mockLib.setNotificationChannelAsync(id, channel),
  scheduleNotificationAsync: (request: { identifier: string }) =>
    mockLib.scheduleNotificationAsync(request),
  cancelScheduledNotificationAsync: (id: string) => mockLib.cancelScheduledNotificationAsync(id),
  dismissAllNotificationsAsync: () => mockLib.dismissAllNotificationsAsync(),
  getLastNotificationResponse: () => mockLib.lastResponse,
  addNotificationResponseReceivedListener: (listener: (response: Response) => void) => {
    mockLib.responseListener = listener;
    return { remove: mockLib.remove };
  },
}));

function adapter(): NativeReminders {
  const native = loadNotifications();
  if (native === null) {
    throw new Error('expected the adapter');
  }
  return native;
}

function response(identifier: string, data: unknown, action = DEFAULT_ACTION): Response {
  return {
    actionIdentifier: action,
    notification: { date: 1000, request: { identifier, content: { data } } },
  };
}

const REQUEST: ReminderRequest = {
  id: 'comeback-day-1',
  day: 1,
  at: 1_800_000_000_000,
  title: 'Title',
  body: 'Body',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockLib.responseListener = null;
  mockLib.lastResponse = null;
});

describe('the Android notifications adapter', () => {
  it('reads the permission', async () => {
    mockLib.getPermissionsAsync.mockResolvedValue({
      status: 'undetermined',
      granted: false,
      canAskAgain: true,
      expires: 'never',
    });
    await expect(adapter().getPermission()).resolves.toEqual({ granted: false, canAskAgain: true });
  });

  it('creates the Reminders channel before asking, so Android 13 shows its prompt', async () => {
    mockLib.requestPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
    await expect(adapter().requestPermission()).resolves.toEqual({
      granted: true,
      canAskAgain: true,
    });
    expect(mockLib.setNotificationChannelAsync).toHaveBeenCalledWith(REMINDER_CHANNEL_ID, {
      name: REMINDER_CHANNEL_NAME,
      description: REMINDER_CHANNEL_DESCRIPTION,
      importance: 5,
    });
    expect(mockLib.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      mockLib.requestPermissionsAsync.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('schedules each reminder on the Reminders channel at its date, by its own id', async () => {
    await adapter().schedule([REQUEST, { ...REQUEST, id: 'comeback-day-3', day: 3 }]);
    expect(mockLib.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
    expect(mockLib.scheduleNotificationAsync.mock.calls).toEqual([
      [
        {
          identifier: 'comeback-day-1',
          content: { title: 'Title', body: 'Body', data: { reminderDay: 1 } },
          trigger: { type: 'date', date: 1_800_000_000_000, channelId: 'reminders' },
        },
      ],
      [
        {
          identifier: 'comeback-day-3',
          content: { title: 'Title', body: 'Body', data: { reminderDay: 3 } },
          trigger: { type: 'date', date: 1_800_000_000_000, channelId: 'reminders' },
        },
      ],
    ]);
  });

  it('cancels by id and clears the shade', async () => {
    const native = adapter();
    await native.cancel(['comeback-day-1', 'comeback-day-7']);
    await native.dismissShown();
    expect(mockLib.cancelScheduledNotificationAsync.mock.calls).toEqual([
      ['comeback-day-1'],
      ['comeback-day-7'],
    ]);
    expect(mockLib.dismissAllNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('reports taps with the reminder day, including the one that opened the app', () => {
    mockLib.lastResponse = response('comeback-day-7', { reminderDay: 7 });
    const listener = jest.fn();
    const unsubscribe = adapter().subscribeTaps(listener);
    mockLib.responseListener?.(response('comeback-day-3', { reminderDay: 3 }));
    mockLib.responseListener?.(response('other', { reminderDay: 2 }));
    mockLib.responseListener?.(response('comeback-day-1', { reminderDay: 1 }, 'dismiss'));
    expect(listener.mock.calls).toEqual([
      [{ key: 'comeback-day-7@1000', day: 7 }],
      [{ key: 'comeback-day-3@1000', day: 3 }],
      [{ key: 'other@1000', day: null }],
    ]);
    unsubscribe();
    expect(mockLib.remove).toHaveBeenCalledTimes(1);
  });
});
