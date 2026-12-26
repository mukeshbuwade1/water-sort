import { getNetworkStateAsync } from 'expo-network';

import { isInternetReachable } from '@/ads/internet';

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
