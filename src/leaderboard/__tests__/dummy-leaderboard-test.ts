import { mulberry32 } from '@/game';
import {
  buildDummyLeaderboard,
  buildSeededLeaderboard,
  DUMMY_PLAYER_COUNT,
  DUMMY_PLAYER_NAMES,
  LEADERBOARD_SIZE,
  LEVEL_GAP_ABOVE_MAX,
  LEVEL_GAP_ABOVE_MIN,
  LEVEL_GAP_BELOW_MAX,
  PLAYER_RANK_MAX,
  PLAYER_RANK_MIN,
} from '@/leaderboard/dummy-leaderboard';
import { type LeaderboardRow } from '@/leaderboard/types';
import { validateDisplayName } from '@/player/display-name';

const NAME = 'Big Bob';

/** A `random` that returns `values` in order and throws once they run out. */
function sequence(values: readonly number[]): () => number {
  let next = 0;
  return () => {
    if (next >= values.length) {
      throw new Error(`random called more than ${values.length} times`);
    }
    const value = values[next];
    next += 1;
    return value;
  };
}

/** A `random` that returns `value` for exactly one build (26 calls). */
function constant(value: number): () => number {
  return sequence(Array.from({ length: LEADERBOARD_SIZE }, () => value));
}

function playerRow(rows: readonly LeaderboardRow[]): LeaderboardRow {
  const players = rows.filter((row) => row.isPlayer);
  expect(players).toHaveLength(1);
  return players[0];
}

function rankFor(random: () => number): number {
  return playerRow(buildDummyLeaderboard({ playerName: NAME, playerLevel: 10, random })).rank;
}

/** Rows from a player rank and per-rank levels; dummies fill the other ranks in Table N order. */
function expectedRows(playerRank: number, levels: readonly number[]): LeaderboardRow[] {
  let dummyIndex = 0;
  return levels.map((level, index) => {
    const rank = index + 1;
    if (rank === playerRank) {
      return { rank, name: NAME, level, isPlayer: true };
    }
    const name = DUMMY_PLAYER_NAMES[dummyIndex];
    dummyIndex += 1;
    return { rank, name, level, isPlayer: false };
  });
}

/** Checks every ordering rule of AC-4 for one board and player level. */
function expectBelievableOrder(rows: readonly LeaderboardRow[], level: number) {
  expect(rows).toHaveLength(LEADERBOARD_SIZE);
  expect(rows.map((row) => row.rank)).toEqual(
    Array.from({ length: LEADERBOARD_SIZE }, (_, index) => index + 1),
  );
  const player = playerRow(rows);
  expect(player.rank).toBeGreaterThanOrEqual(PLAYER_RANK_MIN);
  expect(player.rank).toBeLessThanOrEqual(PLAYER_RANK_MAX);
  expect(player.level).toBe(level);
  for (const row of rows) {
    expect(Number.isInteger(row.level)).toBe(true);
    expect(row.level).toBeGreaterThanOrEqual(1);
  }
  for (let index = 0; index < player.rank - 1; index += 1) {
    expect(rows[index].level).toBeGreaterThan(rows[index + 1].level);
  }
  for (let index = player.rank; index < LEADERBOARD_SIZE; index += 1) {
    expect(rows[index].level).toBeLessThanOrEqual(rows[index - 1].level);
    expect(rows[index].level).toBeLessThanOrEqual(level);
  }
  expect(rows.filter((row) => !row.isPlayer).map((row) => row.name)).toEqual([
    ...DUMMY_PLAYER_NAMES,
  ]);
}

describe('constants', () => {
  it('match the spec', () => {
    expect(DUMMY_PLAYER_COUNT).toBe(25);
    expect(LEADERBOARD_SIZE).toBe(26);
    expect(PLAYER_RANK_MIN).toBe(1);
    expect(PLAYER_RANK_MAX).toBe(5);
    expect(LEVEL_GAP_ABOVE_MIN).toBe(1);
    expect(LEVEL_GAP_ABOVE_MAX).toBe(3);
    expect(LEVEL_GAP_BELOW_MAX).toBe(2);
  });

  it('has 25 distinct dummy names that are valid display names', () => {
    expect(DUMMY_PLAYER_NAMES).toHaveLength(DUMMY_PLAYER_COUNT);
    expect(new Set(DUMMY_PLAYER_NAMES).size).toBe(DUMMY_PLAYER_COUNT);
    for (const name of DUMMY_PLAYER_NAMES) {
      expect(validateDisplayName(name)).toEqual({ ok: true, name });
    }
  });

  it('lists the names of Table N in order', () => {
    expect(DUMMY_PLAYER_NAMES[0]).toBe('AquaQueen');
    expect(DUMMY_PLAYER_NAMES[9]).toBe('PuddleJumper');
    expect(DUMMY_PLAYER_NAMES[18]).toBe('NeonNectar');
    expect(DUMMY_PLAYER_NAMES[24]).toBe('PotionPilot');
  });
});

describe('player rank', () => {
  it('is 1 for random 0 and 5 for random 0.999999', () => {
    expect(rankFor(constant(0))).toBe(1);
    expect(rankFor(constant(0.999999))).toBe(5);
  });

  it.each([
    [0.1, 1],
    [0.3, 2],
    [0.5, 3],
    [0.7, 4],
    [0.9, 5],
  ])('is %d for random %d', (value, rank) => {
    expect(rankFor(constant(value))).toBe(rank);
  });

  it('splits [0, 1) into five equal fifths', () => {
    const counts = [0, 0, 0, 0, 0];
    for (let index = 0; index < 1000; index += 1) {
      counts[rankFor(constant((index + 0.5) / 1000)) - 1] += 1;
    }
    expect(counts).toEqual([200, 200, 200, 200, 200]);
  });

  it.each([
    [1, 5],
    [1.5, 5],
    [-0.1, 1],
    [NaN, 1],
    [Infinity, 1],
  ])('clamps random %d to rank %d', (value, rank) => {
    expect(rankFor(constant(value))).toBe(rank);
  });

  it('is equally likely through the seeded path', () => {
    const counts = [0, 0, 0, 0, 0];
    for (let seed = 0; seed < 10_000; seed += 1) {
      const rows = buildSeededLeaderboard({ playerName: NAME, playerLevel: 10, seed });
      counts[playerRow(rows).rank - 1] += 1;
    }
    for (const count of counts) {
      expect(count).toBeGreaterThanOrEqual(1900);
      expect(count).toBeLessThanOrEqual(2100);
    }
  });
});

describe('worked examples (Table E)', () => {
  it('E1: random 0, level 57', () => {
    const rows = buildDummyLeaderboard({ playerName: NAME, playerLevel: 57, random: constant(0) });
    expect(rows).toEqual(
      expectedRows(
        1,
        Array.from({ length: LEADERBOARD_SIZE }, () => 57),
      ),
    );
  });

  it('E2: random 0.999999, level 57', () => {
    const rows = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: 57,
      random: constant(0.999999),
    });
    const below = Array.from({ length: 21 }, (_, index) => 57 - 2 * (index + 1));
    expect(below[0]).toBe(55);
    expect(below[20]).toBe(15);
    expect(rows).toEqual(expectedRows(5, [69, 66, 63, 60, 57, ...below]));
  });

  it('E3: random 0.999999, level 1 (player ranked 5th)', () => {
    const rows = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: 1,
      random: constant(0.999999),
    });
    expect(rows).toEqual(
      expectedRows(5, [13, 10, 7, 4, 1, ...Array.from({ length: 21 }, () => 1)]),
    );
  });

  it('E4: random 0, level 1 (player ranked 1st)', () => {
    const rows = buildDummyLeaderboard({ playerName: NAME, playerLevel: 1, random: constant(0) });
    expect(rows).toEqual(
      expectedRows(
        1,
        Array.from({ length: LEADERBOARD_SIZE }, () => 1),
      ),
    );
  });

  it('E5: a mixed sequence of exactly 26 values, level 10', () => {
    const values = [0.5, 0, 0.7, ...Array.from({ length: 23 }, () => 0.4)];
    expect(values).toHaveLength(26);
    const rows = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: 10,
      random: sequence(values),
    });
    const levels = [14, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, ...Array.from({ length: 14 }, () => 1)];
    expect(rows).toEqual(expectedRows(3, levels));
    expect(rows[0].name).toBe('AquaQueen');
    expect(rows[1].name).toBe('BubbleBoss');
    expect(rows[3].name).toBe('PourMaster');
    expect(rows[25].name).toBe('PotionPilot');
  });

  it('calls random exactly 26 times for every player rank', () => {
    for (const value of [0, 0.3, 0.5, 0.7, 0.999999]) {
      let calls = 0;
      buildDummyLeaderboard({
        playerName: NAME,
        playerLevel: 1,
        random: () => {
          calls += 1;
          return value;
        },
      });
      expect(calls).toBe(26);
    }
  });
});

describe('level ordering', () => {
  it.each([1, 2, 3, 10, 57, 9999])('looks believable for level %d over seeds 1 to 200', (level) => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const rows = buildDummyLeaderboard({
        playerName: NAME,
        playerLevel: level,
        random: mulberry32(seed),
      });
      expectBelievableOrder(rows, level);
    }
  });
});

describe("the player's row", () => {
  it.each([NAME, 'ABCDEFGHIJKLMNOPQRST', '😀😀😀'])('keeps the name %j exactly', (name) => {
    const rows = buildDummyLeaderboard({
      playerName: name,
      playerLevel: 12,
      random: constant(0.5),
    });
    expect(playerRow(rows)).toEqual({ rank: 3, name, level: 12, isPlayer: true });
  });

  it.each([
    [7.8, 7],
    [0, 1],
    [-5, 1],
    [NaN, 1],
    [Infinity, 1],
  ])('cleans level %d to %d', (input, level) => {
    const rows = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: input,
      random: constant(0),
    });
    expect(playerRow(rows).level).toBe(level);
    expectBelievableOrder(rows, level);
  });

  it('always gives LEADERBOARD_SIZE rows', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      expect(buildSeededLeaderboard({ playerName: NAME, playerLevel: 3, seed })).toHaveLength(
        LEADERBOARD_SIZE,
      );
    }
  });
});

describe('purity and determinism', () => {
  it('does not mutate a frozen input', () => {
    const input = Object.freeze({ playerName: NAME, playerLevel: 20, random: mulberry32(7) });
    expect(() => buildDummyLeaderboard(input)).not.toThrow();
    expect(input.playerLevel).toBe(20);
    expect(input.playerName).toBe(NAME);
  });

  it('gives the same board for the same values', () => {
    const first = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: 20,
      random: mulberry32(9),
    });
    const second = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: 20,
      random: mulberry32(9),
    });
    expect(second).toEqual(first);
  });

  it('builds the seeded board from a fresh mulberry32 generator on every call', () => {
    const first = buildSeededLeaderboard({ playerName: NAME, playerLevel: 33, seed: 42 });
    const second = buildSeededLeaderboard({ playerName: NAME, playerLevel: 33, seed: 42 });
    const direct = buildDummyLeaderboard({
      playerName: NAME,
      playerLevel: 33,
      random: mulberry32(42),
    });
    expect(second).toEqual(first);
    expect(first).toEqual(direct);
  });
});
