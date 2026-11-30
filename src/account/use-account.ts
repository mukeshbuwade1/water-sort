import { useSyncExternalStore } from 'react';

import { getAccountState, subscribeAccount } from '@/account/account';
import { type AccountState } from '@/account/types';

/** The account state; the snapshot object is replaced only when a value changes. */
export function useAccount(): AccountState {
  return useSyncExternalStore(subscribeAccount, getAccountState, getAccountState);
}
