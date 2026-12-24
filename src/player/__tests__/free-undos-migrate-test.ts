import { createDefaultPlayerData } from '@/player/defaults';
import { freeUndosLeft, MAX_FREE_UNDOS } from '@/player/free-undos';
import { parseStoredPlayerData } from '@/player/migrate';

const NOW = 50_000;
const random = () => 0.5;

/** A clean stored schema 3 document, as a schema 3 build wrote it: no `freeUndosUsed`. */
function schema3(): Record<string, unknown> {
  const { freeUndosUsed: _freeUndosUsed, ...rest } = createDefaultPlayerData(NOW, random);
  return { ...rest, schemaVersion: 3, coins: 340 };
}

function parse(value: unknown) {
  return parseStoredPlayerData(JSON.stringify(value), NOW, random);
}

describe('free undos per player (schema 4)', () => {
  it('a new player has used none', () => {
    expect(createDefaultPlayerData(NOW, random).freeUndosUsed).toBe(0);
  });

  it('repairs a schema 3 document into schema 4 with none used, keeping every other field', () => {
    const { data, status } = parse(schema3());
    expect(status).toBe('repaired');
    expect(data).toEqual({ ...schema3(), schemaVersion: 4, freeUndosUsed: 0 });
  });

  it.each<[unknown, number]>([
    [2, 2],
    [2.9, 2],
    [-1, 0],
    [99, MAX_FREE_UNDOS],
    ['3', 0],
    [null, 0],
  ])('reads a stored count of %p as %i', (stored, expected) => {
    expect(
      parse({ ...schema3(), schemaVersion: 4, freeUndosUsed: stored }).data.freeUndosUsed,
    ).toBe(expected);
  });

  it.each<[number, number, number]>([
    [0, 3, 3],
    [2, 3, 1],
    [3, 3, 0],
    [5, 3, 0],
    [0, 0, 0],
  ])('after %i used of %i, %i are left', (used, allowance, left) => {
    expect(freeUndosLeft(used, allowance)).toBe(left);
  });
});
