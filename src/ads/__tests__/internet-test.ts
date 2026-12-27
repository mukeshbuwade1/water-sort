import { getNetworkStateAsync } from 'expo-network';

import { isAdServerReachable, isInternetReachable } from '@/ads/internet';

jest.mock('expo-network', () => ({ getNetworkStateAsync: jest.fn() }));

const getState = jest.mocked(getNetworkStateAsync);

describe('isInternetReachable', () => {
  it('follows Android confirming the internet works', async () => {
    getState.mockResolvedValue({ isConnected: true, isInternetReachable: true });
    await expect(isInternetReachable()).resolves.toBe(true);
    getState.mockResolvedValue({ isConnected: true, isInternetReachable: false });
    await expect(isInternetReachable()).resolves.toBe(false);
    getState.mockResolvedValue({ isConnected: false, isInternetReachable: false });
    await expect(isInternetReachable()).resolves.toBe(false);
  });

  it('falls back to the connection when reachability is unknown', async () => {
    getState.mockResolvedValue({ isConnected: false });
    await expect(isInternetReachable()).resolves.toBe(false);
  });

  it('counts as online when the state cannot be read, so the ad network is believed', async () => {
    getState.mockResolvedValue({});
    await expect(isInternetReachable()).resolves.toBe(true);
    getState.mockRejectedValue(new Error('no module'));
    await expect(isInternetReachable()).resolves.toBe(true);
  });
});

describe('isAdServerReachable', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  afterAll(() => fetchMock.mockRestore());

  it('is true when any ad server answers, whatever the status', async () => {
    fetchMock.mockRejectedValue(new Error('blocked'));
    fetchMock.mockResolvedValueOnce({ status: 404 } as Response);
    await expect(isAdServerReachable()).resolves.toBe(true);
  });

  it('is false when every ad server is blocked', async () => {
    fetchMock.mockRejectedValue(new Error('blocked'));
    await expect(isAdServerReachable()).resolves.toBe(false);
  });
});
