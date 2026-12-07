import {
  chestTimeline,
  completedChestSuffix,
  levelChestCoinsText,
  levelChestEventParams,
  levelChestHeartsText,
  levelChestLabel,
  nextChestHint,
} from '@/game-ui/level-chest-model';
import { MAX_LIVES } from '@/player/lives';
import { type LevelChest } from '@/rewards/level-chest';

/** AC-3: the level chest strings (Table L), the event parameters and the timeline (Table T). */

function levelChest(coins: number): LevelChest {
  return { kind: 'level', coins, refillsHearts: false };
}

function bigChest(coins: number): LevelChest {
  return { kind: 'big', coins, refillsHearts: true };
}

describe('the COMPLETED! chest strings (Table L)', () => {
  it.each<[string, string]>([
    [levelChestCoinsText(levelChest(50)), '+50'],
    [levelChestCoinsText(bigChest(10_000)), '+10,000'],
    [levelChestLabel(levelChest(1)), 'Level chest: 1 coin'],
    [levelChestLabel(levelChest(50)), 'Level chest: 50 coins'],
    [levelChestLabel(levelChest(1234)), 'Level chest: 1,234 coins'],
    [levelChestLabel(bigChest(200)), 'Big chest: 200 coins and full hearts'],
    [levelChestLabel(bigChest(1)), 'Big chest: 1 coin and full hearts'],
    [completedChestSuffix(levelChest(50)), ' Level chest: 50 coins.'],
    [completedChestSuffix(bigChest(200)), ' Big chest: 200 coins and full hearts.'],
  ])('%p is %p', (actual, expected) => {
    expect(actual).toBe(expected);
  });

  it('shows FULL HEARTS for a big chest only', () => {
    expect(levelChestHeartsText(bigChest(200))).toBe('FULL HEARTS');
    expect(levelChestHeartsText(levelChest(50))).toBeNull();
  });
});

describe('nextChestHint (Table L)', () => {
  it.each<[number, 'level' | 'big', string]>([
    [3, 'level', 'Chest in 3 levels'],
    [1, 'level', 'Chest in 1 level'],
    [10, 'big', 'Big chest in 10 levels'],
    [1, 'big', 'Big chest in 1 level'],
    [1000, 'big', 'Big chest in 1,000 levels'],
  ])('%i levels left to a %s chest: %p', (levelsLeft, kind, text) => {
    expect(nextChestHint({ level: 10, kind, levelsLeft })).toEqual({
      kind,
      text,
      accessibilityLabel: text,
    });
  });

  it('is null when no chest is left', () => {
    expect(nextChestHint(null)).toBeNull();
  });
});

describe('levelChestEventParams', () => {
  it('sends the level chest with no hearts', () => {
    expect(levelChestEventParams(10, levelChest(50))).toEqual({ level: 10, coins: 50, hearts: 0 });
  });

  it('sends the big chest with full hearts', () => {
    expect(levelChestEventParams(50, bigChest(200))).toEqual({
      level: 50,
      coins: 200,
      hearts: MAX_LIVES,
    });
  });
});

describe('chestTimeline (Table T)', () => {
  it('takes the streak line slot without a streak bonus', () => {
    expect(chestTimeline(false)).toEqual({ revealAtMs: 600, openAtMs: 1000 });
  });

  it('waits for the streak count with a streak bonus', () => {
    expect(chestTimeline(true)).toEqual({ revealAtMs: 1200, openAtMs: 1600 });
  });
});
