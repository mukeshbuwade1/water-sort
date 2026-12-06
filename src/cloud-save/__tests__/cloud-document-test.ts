import { L } from '@/cloud-save/__fixtures__/player-data';
import {
  deleteCloudDocument,
  readCloudDocument,
  USERS_COLLECTION,
  writeCloudDocument,
} from '@/cloud-save/cloud-document';
import { type PlayerData } from '@/player/types';

jest.mock('firebase/firestore', () => ({
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  getDocFromServer: jest.fn(),
  serverTimestamp: jest.fn(),
  setDoc: jest.fn(),
}));

type FirestoreMocks = {
  deleteDoc: jest.Mock;
  doc: jest.Mock;
  getDoc: jest.Mock;
  getDocFromServer: jest.Mock;
  serverTimestamp: jest.Mock;
  setDoc: jest.Mock;
};

const firestore = jest.requireMock<FirestoreMocks>('firebase/firestore');
const db = { kind: 'db' } as unknown as Parameters<typeof readCloudDocument>[0];
const ref = { path: 'users/u1' };
const SERVER_TIME = { kind: 'serverTimestamp' };

function snapshot(exists: boolean, data: unknown) {
  return { exists: () => exists, data: () => data };
}

beforeEach(() => {
  jest.clearAllMocks();
  firestore.doc.mockReturnValue(ref);
  firestore.serverTimestamp.mockReturnValue(SERVER_TIME);
});

describe('readCloudDocument', () => {
  it('F1: reads users/{uid} from the server and resolves its data', async () => {
    const data = { coins: 5 };
    firestore.getDocFromServer.mockResolvedValue(snapshot(true, data));
    await expect(readCloudDocument(db, 'u1')).resolves.toBe(data);
    expect(USERS_COLLECTION).toBe('users');
    expect(firestore.doc).toHaveBeenCalledWith(db, 'users', 'u1');
    expect(firestore.getDocFromServer).toHaveBeenCalledWith(ref);
    expect(firestore.getDoc).not.toHaveBeenCalled();
  });

  it('F1: resolves null when the document does not exist', async () => {
    firestore.getDocFromServer.mockResolvedValue(snapshot(false, undefined));
    await expect(readCloudDocument(db, 'u1')).resolves.toBeNull();
    expect(firestore.getDoc).not.toHaveBeenCalled();
  });

  it('F1: passes a rejection through unchanged', async () => {
    const error = { code: 'unavailable' };
    firestore.getDocFromServer.mockRejectedValue(error);
    await expect(readCloudDocument(db, 'u1')).rejects.toBe(error);
  });
});

describe('writeCloudDocument', () => {
  it('F2: sets the 14 player fields plus a server timestamp, and returns the promise', () => {
    const promise = Promise.resolve();
    firestore.setDoc.mockReturnValue(promise);
    expect(writeCloudDocument(db, 'u1', L)).toBe(promise);
    expect(firestore.doc).toHaveBeenCalledWith(db, 'users', 'u1');
    expect(firestore.setDoc).toHaveBeenCalledTimes(1);
    const args: unknown[] = firestore.setDoc.mock.calls[0];
    expect(args).toHaveLength(2);
    expect(args[0]).toBe(ref);
    expect(args[1]).toEqual({ ...L, serverUpdatedAt: SERVER_TIME });
    expect(Object.keys(args[1] as object)).toHaveLength(15);
  });

  it('F2: never sends other properties of the document', () => {
    firestore.setDoc.mockReturnValue(Promise.resolve());
    const withExtra = { ...L, extra: 1 } as PlayerData;
    void writeCloudDocument(db, 'u1', withExtra);
    const payload: unknown = firestore.setDoc.mock.calls[0]?.[1];
    expect(payload).not.toHaveProperty('extra');
    expect(payload).toEqual({ ...L, serverUpdatedAt: SERVER_TIME });
  });

  it('F2: copies prompts key by key, never sending other properties on it', () => {
    firestore.setDoc.mockReturnValue(Promise.resolve());
    const withExtra = { ...L, prompts: { ...L.prompts, email: 'a@b.c' } } as PlayerData;
    void writeCloudDocument(db, 'u1', withExtra);
    const payload = firestore.setDoc.mock.calls[0]?.[1] as { prompts: object };
    expect(payload.prompts).toEqual(L.prompts);
    expect(payload.prompts).not.toBe(withExtra.prompts);
    expect(Object.keys(payload.prompts)).toEqual(Object.keys(L.prompts));
  });

  it('F2: copies rewards key by key, never sending other properties on it', () => {
    firestore.setDoc.mockReturnValue(Promise.resolve());
    const withExtra = { ...L, rewards: { ...L.rewards, email: 'a@b.c' } } as PlayerData;
    void writeCloudDocument(db, 'u1', withExtra);
    const payload = firestore.setDoc.mock.calls[0]?.[1] as { rewards: object };
    expect(payload.rewards).toEqual(L.rewards);
    expect(payload.rewards).not.toBe(withExtra.rewards);
    expect(Object.keys(payload.rewards)).toEqual([
      'dailyNextDay',
      'dailyLastClaimDate',
      'winStreak',
      'bestWinStreak',
      'chestLevel',
    ]);
  });

  it('F2: writes a null dailyLastClaimDate as null', () => {
    firestore.setDoc.mockReturnValue(Promise.resolve());
    const neverClaimed = { ...L, rewards: { ...L.rewards, dailyLastClaimDate: null } };
    void writeCloudDocument(db, 'u1', neverClaimed);
    const payload = firestore.setDoc.mock.calls[0]?.[1] as { rewards: Record<string, unknown> };
    expect(payload.rewards).toHaveProperty('dailyLastClaimDate', null);
  });
});

describe('deleteCloudDocument', () => {
  it('F3: deletes users/{uid} and returns the promise', () => {
    const promise = Promise.resolve();
    firestore.deleteDoc.mockReturnValue(promise);
    expect(deleteCloudDocument(db, 'u1')).toBe(promise);
    expect(firestore.doc).toHaveBeenCalledWith(db, 'users', 'u1');
    expect(firestore.deleteDoc).toHaveBeenCalledWith(ref);
  });

  it('F3: passes a rejection through unchanged', async () => {
    const error = { code: 'permission-denied' };
    firestore.deleteDoc.mockRejectedValue(error);
    await expect(deleteCloudDocument(db, 'u1')).rejects.toBe(error);
  });
});
