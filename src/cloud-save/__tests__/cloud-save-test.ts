import { L } from '@/cloud-save/__fixtures__/player-data';
import { flush } from '@/cloud-save/__fixtures__/sync-harness';
import type * as CloudSaveModule from '@/cloud-save/cloud-save';

jest.mock('firebase/firestore', () => ({
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  getDocFromServer: jest.fn(),
  serverTimestamp: jest.fn(),
  setDoc: jest.fn(),
}));

jest.mock('@/firebase', () => ({
  getAuthUserSnapshot: jest.fn(),
  getFirebaseServices: jest.fn(),
  subscribeAuthUser: jest.fn(),
}));

jest.mock('@/player/store', () => ({
  getCanSavePlayer: jest.fn(),
  getPlayerSnapshot: jest.fn(),
  subscribePlayer: jest.fn(),
  updatePlayer: jest.fn(),
}));

type FirestoreMocks = Record<
  'deleteDoc' | 'doc' | 'getDocFromServer' | 'serverTimestamp' | 'setDoc',
  jest.Mock
>;
type FirebaseMocks = Record<
  'getAuthUserSnapshot' | 'getFirebaseServices' | 'subscribeAuthUser',
  jest.Mock
>;
type StoreMocks = Record<
  'getCanSavePlayer' | 'getPlayerSnapshot' | 'subscribePlayer' | 'updatePlayer',
  jest.Mock
>;

/** Loads a fresh cloud-save module, so its controller starts unstarted. */
function setup({ services }: { services: object | null }) {
  jest.resetModules();
  const firestore = jest.requireMock<FirestoreMocks>('firebase/firestore');
  const firebase = jest.requireMock<FirebaseMocks>('@/firebase');
  const store = jest.requireMock<StoreMocks>('@/player/store');
  firebase.getFirebaseServices.mockReturnValue(services);
  firebase.getAuthUserSnapshot.mockReturnValue({ status: 'signedIn', uid: 'u1' });
  firebase.subscribeAuthUser.mockReturnValue(jest.fn());
  store.getCanSavePlayer.mockReturnValue(true);
  store.getPlayerSnapshot.mockReturnValue(L);
  store.subscribePlayer.mockReturnValue(jest.fn());
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const cloudSave = jest.requireActual<typeof CloudSaveModule>('@/cloud-save/cloud-save');
  return { firestore, firebase, store, warn, ...cloudSave };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('startCloudSave', () => {
  it('does nothing, warning nothing, when Firebase is off', () => {
    const { firestore, firebase, store, warn, startCloudSave } = setup({ services: null });
    expect(firebase.getFirebaseServices).not.toHaveBeenCalled();
    startCloudSave();
    startCloudSave();
    expect(firebase.getFirebaseServices).toHaveBeenCalledTimes(1);
    expect(firebase.subscribeAuthUser).not.toHaveBeenCalled();
    expect(store.subscribePlayer).not.toHaveBeenCalled();
    for (const mock of Object.values(firestore)) {
      expect(mock).not.toHaveBeenCalled();
    }
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads users/{uid} from the server and writes the local document back', async () => {
    const db = { kind: 'db' };
    const ref = { path: 'users/u1' };
    const { firestore, startCloudSave } = setup({ services: { db } });
    firestore.doc.mockReturnValue(ref);
    firestore.getDocFromServer.mockResolvedValue({ exists: () => false, data: () => undefined });
    firestore.setDoc.mockReturnValue(new Promise<void>(() => undefined));
    expect(() => startCloudSave()).not.toThrow();
    expect(firestore.doc).toHaveBeenCalledWith(db, 'users', 'u1');
    expect(firestore.getDocFromServer).toHaveBeenCalledWith(ref);
    await flush();
    expect(firestore.setDoc).toHaveBeenCalledWith(ref, expect.objectContaining({ coins: 100 }));
  });
});

describe('deleteCloudSaveDocument (AC-24)', () => {
  it("deletes users/{uid} with the app's Firestore", async () => {
    const db = { kind: 'db' };
    const ref = { path: 'users/u9' };
    const { firestore, deleteCloudSaveDocument } = setup({ services: { db } });
    firestore.doc.mockReturnValue(ref);
    firestore.deleteDoc.mockResolvedValue(undefined);
    await expect(deleteCloudSaveDocument('u9')).resolves.toBeUndefined();
    expect(firestore.doc).toHaveBeenCalledWith(db, 'users', 'u9');
    expect(firestore.deleteDoc).toHaveBeenCalledWith(ref);
  });

  it('rejects with code unavailable when Firebase is off', async () => {
    const { firestore, deleteCloudSaveDocument } = setup({ services: null });
    await expect(deleteCloudSaveDocument('u9')).rejects.toMatchObject({ code: 'unavailable' });
    expect(firestore.deleteDoc).not.toHaveBeenCalled();
  });
});

describe('hold, release and flush before start', () => {
  it('do nothing and never throw while cloud save is idle', async () => {
    const { firestore, holdCloudSave, releaseCloudSave, flushCloudSave } = setup({
      services: { db: {} },
    });
    expect(() => holdCloudSave()).not.toThrow();
    expect(() => releaseCloudSave({ rewrite: true })).not.toThrow();
    await expect(flushCloudSave()).resolves.toBe(false);
    expect(firestore.setDoc).not.toHaveBeenCalled();
  });
});
