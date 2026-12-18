import {
  DELETE_BATCH_LIMIT,
  deleteWebsiteData,
  RATE_LIMITS_COLLECTION,
  WEBSITE_REPORT_COLLECTIONS,
} from '@/account/website-data';

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db: unknown, name: string) => ({ collection: name })),
  deleteDoc: jest.fn(),
  doc: jest.fn((_db: unknown, name: string, id: string) => ({ path: `${name}/${id}` })),
  getDocs: jest.fn(),
  query: jest.fn((source: { collection: string }, filter: unknown) => ({ source, filter })),
  where: jest.fn((field: string, op: string, value: string) => ({ field, op, value })),
  writeBatch: jest.fn(),
}));

type Ref = { path: string };
type Batch = { delete: jest.Mock; commit: jest.Mock };
type FirestoreMocks = {
  collection: jest.Mock;
  deleteDoc: jest.Mock;
  doc: jest.Mock;
  getDocs: jest.Mock;
  query: jest.Mock;
  where: jest.Mock;
  writeBatch: jest.Mock;
};

const firestore = jest.requireMock<FirestoreMocks>('firebase/firestore');
const db = { kind: 'db' } as unknown as Parameters<typeof deleteWebsiteData>[0];

/** Every batch the code commits, with the paths it deleted, and the order of all writes. */
let batches: Ref[][];
let order: string[];

function refs(name: string, count: number): Ref[] {
  return Array.from({ length: count }, (_, index) => ({ path: `${name}/r${index}` }));
}

/** `getDocs` answers with these documents for each collection the query names. */
function givenDocs(byCollection: Record<string, Ref[]>): void {
  firestore.getDocs.mockImplementation((q: { source: { collection: string } }) => {
    order.push(`list:${q.source.collection}`);
    const found = byCollection[q.source.collection] ?? [];
    return Promise.resolve({ docs: found.map((ref) => ({ ref })) });
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  batches = [];
  order = [];
  firestore.writeBatch.mockImplementation(() => {
    const deleted: Ref[] = [];
    const batch: Batch = {
      delete: jest.fn((ref: Ref) => deleted.push(ref)),
      commit: jest.fn(() => {
        batches.push(deleted);
        order.push(`commit:${deleted.length}`);
        return Promise.resolve();
      }),
    };
    return batch;
  });
  firestore.deleteDoc.mockImplementation((ref: Ref) => {
    order.push(`delete:${ref.path}`);
    return Promise.resolve();
  });
  givenDocs({});
});

describe('deleteWebsiteData', () => {
  it('WD1: lists only the documents this account sent, in reports then screenshots', async () => {
    await deleteWebsiteData(db, 'u1');
    expect(WEBSITE_REPORT_COLLECTIONS).toEqual(['reports', 'reportScreenshots']);
    expect(firestore.where).toHaveBeenCalledTimes(2);
    expect(firestore.where).toHaveBeenNthCalledWith(1, 'uid', '==', 'u1');
    expect(firestore.where).toHaveBeenNthCalledWith(2, 'uid', '==', 'u1');
    expect(firestore.where).not.toHaveBeenCalledWith('playerId', expect.anything(), 'u1');
    expect(order).toEqual([
      'list:reports',
      'list:reportScreenshots',
      `delete:${RATE_LIMITS_COLLECTION}/u1`,
    ]);
  });

  it('WD2: deletes every report and screenshot, then the rate-limit stamp last', async () => {
    const reports = refs('reports', 2);
    const screenshots = refs('reportScreenshots', 1);
    givenDocs({ reports, reportScreenshots: screenshots });
    await deleteWebsiteData(db, 'u1');
    expect(batches).toEqual([reports, screenshots]);
    expect(order).toEqual([
      'list:reports',
      'commit:2',
      'list:reportScreenshots',
      'commit:1',
      'delete:rateLimits/u1',
    ]);
  });

  it('WD3: splits large deletions into batches under the Firestore limit', async () => {
    givenDocs({ reports: refs('reports', DELETE_BATCH_LIMIT + 5) });
    await deleteWebsiteData(db, 'u1');
    expect(batches.map((batch) => batch.length)).toEqual([DELETE_BATCH_LIMIT, 5]);
    expect(DELETE_BATCH_LIMIT).toBeLessThanOrEqual(500);
  });

  it('WD4: a stamp still inside its 60 s window (permission-denied) is left, not an error', async () => {
    firestore.deleteDoc.mockRejectedValue({ code: 'permission-denied' });
    await expect(deleteWebsiteData(db, 'u1')).resolves.toBeUndefined();
  });

  it('WD5: any other failure rejects, so the account is not deleted half-way', async () => {
    firestore.deleteDoc.mockRejectedValue({ code: 'unavailable' });
    await expect(deleteWebsiteData(db, 'u1')).rejects.toEqual({ code: 'unavailable' });

    firestore.getDocs.mockRejectedValue({ code: 'unavailable' });
    firestore.deleteDoc.mockClear();
    await expect(deleteWebsiteData(db, 'u1')).rejects.toEqual({ code: 'unavailable' });
    expect(firestore.deleteDoc).not.toHaveBeenCalled();
  });
});
