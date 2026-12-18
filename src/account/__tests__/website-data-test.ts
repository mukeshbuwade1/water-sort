import {
  DELETE_BATCH_LIMIT,
  DELETED_ACCOUNTS_COLLECTION,
  deleteWebsiteData,
  RATE_LIMITS_COLLECTION,
  REPORTS_COLLECTION,
  SCREENSHOTS_COLLECTION,
} from '@/account/website-data';

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db: unknown, name: string) => ({ collection: name })),
  deleteDoc: jest.fn(),
  doc: jest.fn((_db: unknown, name: string, id: string) => ({ path: `${name}/${id}` })),
  getCountFromServer: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn((source: { collection: string }, filter: unknown) => ({ source, filter })),
  serverTimestamp: jest.fn(() => 'SERVER_TIME'),
  setDoc: jest.fn(),
  where: jest.fn((field: string, op: string, value: string) => ({ field, op, value })),
  writeBatch: jest.fn(),
}));

type Ref = { path: string };
type Query = { source: { collection: string } };
type FirestoreMocks = Record<
  | 'collection'
  | 'deleteDoc'
  | 'doc'
  | 'getCountFromServer'
  | 'getDocs'
  | 'query'
  | 'setDoc'
  | 'where'
  | 'writeBatch',
  jest.Mock
>;

const firestore = jest.requireMock<FirestoreMocks>('firebase/firestore');
const db = { kind: 'db' } as unknown as Parameters<typeof deleteWebsiteData>[0];

/** Every batch the code commits, with the paths it deleted, and the order of all reads and writes. */
let batches: string[][];
let order: string[];

/** A stored report: its ID, and whether it has a screenshot. */
type StoredReport = { id: string; hasScreenshot: boolean };

function reports(count: number, hasScreenshot: boolean, prefix = 'r'): StoredReport[] {
  return Array.from({ length: count }, (_, index) => ({ id: `${prefix}${index}`, hasScreenshot }));
}

/** The documents the server holds for this account: its reports, and leftover screenshot IDs. */
function given(stored: { reports?: StoredReport[]; leftoverScreenshots?: string[] }): void {
  const sentReports = stored.reports ?? [];
  const leftovers = stored.leftoverScreenshots ?? [];
  firestore.getDocs.mockImplementation((q: Query) => {
    const name = q.source.collection;
    order.push(`list:${name}`);
    const docs =
      name === REPORTS_COLLECTION
        ? sentReports.map((report) => ({
            id: report.id,
            ref: { path: `${REPORTS_COLLECTION}/${report.id}` },
            get: (field: string) => (field === 'hasScreenshot' ? report.hasScreenshot : undefined),
          }))
        : leftovers.map((id) => ({ id, ref: { path: `${SCREENSHOTS_COLLECTION}/${id}` } }));
    return Promise.resolve({ docs });
  });
  firestore.getCountFromServer.mockImplementation((q: Query) => {
    order.push(`count:${q.source.collection}`);
    return Promise.resolve({ data: () => ({ count: leftovers.length }) });
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  batches = [];
  order = [];
  firestore.writeBatch.mockImplementation(() => {
    const deleted: string[] = [];
    return {
      delete: jest.fn((ref: Ref) => deleted.push(ref.path)),
      commit: jest.fn(() => {
        batches.push(deleted);
        order.push(`commit:${deleted.length}`);
        return Promise.resolve();
      }),
    };
  });
  firestore.deleteDoc.mockImplementation((ref: Ref) => {
    order.push(`delete:${ref.path}`);
    return Promise.resolve();
  });
  firestore.setDoc.mockImplementation((ref: Ref) => {
    order.push(`set:${ref.path}`);
    return Promise.resolve();
  });
  given({});
});

describe('deleteWebsiteData', () => {
  it('WD1: queries only what this account sent, and downloads no screenshot when none is left over', async () => {
    await deleteWebsiteData(db, 'u1');
    expect(firestore.where).toHaveBeenCalledTimes(2);
    expect(firestore.where).toHaveBeenNthCalledWith(1, 'uid', '==', 'u1');
    expect(firestore.where).toHaveBeenNthCalledWith(2, 'uid', '==', 'u1');
    expect(firestore.where).not.toHaveBeenCalledWith('playerId', expect.anything(), 'u1');
    expect(order).toEqual([
      `list:${REPORTS_COLLECTION}`,
      `count:${SCREENSHOTS_COLLECTION}`,
      `delete:${RATE_LIMITS_COLLECTION}/u1`,
      `set:${DELETED_ACCOUNTS_COLLECTION}/u1`,
    ]);
  });

  it('WD2: deletes each report with its screenshot (found by the report ID), then the stamp, then records the deletion', async () => {
    given({ reports: [...reports(1, true, 'shot'), ...reports(1, false, 'plain')] });
    await deleteWebsiteData(db, 'u1');
    expect(batches).toEqual([['reports/shot0', 'reportScreenshots/shot0', 'reports/plain0']]);
    expect(order).toEqual([
      'list:reports',
      'commit:3',
      'count:reportScreenshots',
      'delete:rateLimits/u1',
      'set:deletedAccounts/u1',
    ]);
    expect(firestore.setDoc).toHaveBeenCalledWith(
      { path: 'deletedAccounts/u1' },
      { deletedAt: 'SERVER_TIME' },
    );
  });

  it('WD3: keeps batches under the Firestore limit without splitting a report from its screenshot', async () => {
    // 399 reports fill the first batch to one under the limit; the last report's pair goes next.
    given({ reports: reports(DELETE_BATCH_LIMIT - 1, false).concat(reports(1, true, 'last')) });
    await deleteWebsiteData(db, 'u1');
    expect(batches.map((batch) => batch.length)).toEqual([DELETE_BATCH_LIMIT - 1, 2]);
    expect(batches[1]).toEqual(['reports/last0', 'reportScreenshots/last0']);

    batches = [];
    given({ reports: reports(DELETE_BATCH_LIMIT + 5, false) });
    await deleteWebsiteData(db, 'u1');
    expect(batches.map((batch) => batch.length)).toEqual([DELETE_BATCH_LIMIT, 5]);
    expect(DELETE_BATCH_LIMIT).toBeLessThanOrEqual(500);
  });

  it('WD4: lists and deletes screenshots whose report is already gone, only when the count finds some', async () => {
    given({ leftoverScreenshots: ['old1', 'old2'] });
    await deleteWebsiteData(db, 'u1');
    expect(batches).toEqual([['reportScreenshots/old1', 'reportScreenshots/old2']]);
    expect(order).toEqual([
      'list:reports',
      'count:reportScreenshots',
      'list:reportScreenshots',
      'commit:2',
      'delete:rateLimits/u1',
      'set:deletedAccounts/u1',
    ]);
  });

  it('WD5: a stamp still inside its 60 s window (permission-denied) is left, and the deletion still recorded', async () => {
    firestore.deleteDoc.mockRejectedValue({ code: 'permission-denied' });
    await expect(deleteWebsiteData(db, 'u1')).resolves.toBeUndefined();
    expect(firestore.setDoc).toHaveBeenCalledTimes(1);
  });

  it('WD6: any other failure rejects before the deletion is recorded, so the account is not deleted half-way', async () => {
    firestore.deleteDoc.mockRejectedValue({ code: 'unavailable' });
    await expect(deleteWebsiteData(db, 'u1')).rejects.toEqual({ code: 'unavailable' });
    expect(firestore.setDoc).not.toHaveBeenCalled();

    firestore.getDocs.mockRejectedValue({ code: 'unavailable' });
    firestore.deleteDoc.mockClear();
    await expect(deleteWebsiteData(db, 'u1')).rejects.toEqual({ code: 'unavailable' });
    expect(firestore.deleteDoc).not.toHaveBeenCalled();
    expect(firestore.setDoc).not.toHaveBeenCalled();

    given({});
    firestore.deleteDoc.mockResolvedValue(undefined);
    firestore.setDoc.mockRejectedValue({ code: 'permission-denied' });
    await expect(deleteWebsiteData(db, 'u1')).rejects.toEqual({ code: 'permission-denied' });
  });
});
