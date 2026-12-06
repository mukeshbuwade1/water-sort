import { getRefillState, refillAccessibilityLabel } from '@/game-ui/hearts-model';
import {
  addBottleAccessibilityLabel,
  addBottleBadge,
  notEnoughCoinsMessage,
  undoAccessibilityLabel,
  undoBadge,
} from '@/game-ui/helper-bar-model';
import { getLevelReward, getWinCoins, stuckAddBottleOption } from '@/game-ui/level-outcome';
import { getFreeUndosLeft, getUndoCost } from '@/game-ui/session';
import { buyLivesRefill } from '@/player/actions';
import { DEFAULT_PROMPTS } from '@/player/prompts';
import { DEFAULT_REWARDS } from '@/player/rewards';
import { type PlayerData } from '@/player/types';
import { type RemoteSettings } from '@/remote-settings';

/** Non-default session settings: every consumer must follow these, not the economy constants. */
const MOCK_SETTINGS: RemoteSettings = {
  freeUndosPerAttempt: 1,
  undoCostCoins: 7,
  addBottleCostCoins: 1250,
  refillLivesCostCoins: 90,
  levelRewardCoins: { easy: 11, medium: 22, hard: 33, pro: 44 },
  bonusLevelExtraCoins: 5,
  interstitialEveryNLevels: 4,
  firstInterstitialLevel: 8,
  interstitialMinSeconds: 60,
  rewardedCoinMultiplier: 3,
  signInPromptFirstLevel: 5,
  signInPromptEveryLevels: 10,
  signInPromptMaxShows: 3,
  ratePromptDelayWins: 3,
  ratePromptRetryWins: 10,
  ratePromptMaxShows: 2,
  dailyRewardCoins: [20, 30, 40, 50, 60, 80, 150],
  streakBonus3WinsCoins: 20,
  streakBonus5WinsCoins: 50,
  streakBonus10WinsCoins: 120,
  streakBonusEvery5WinsCoins: 50,
  levelChestEveryLevels: 10,
  levelChestCoins: 50,
  bigChestEveryLevels: 50,
  bigChestCoins: 200,
  streakSaverCostCoins: 60,
  streakSaverMinStreak: 3,
};

jest.mock('@/remote-settings', () => ({ getRemoteSettings: () => MOCK_SETTINGS }));

/** The player document the mocked store holds; `updatePlayer` applies recipes to it. */
const mockPlayer: { data: PlayerData | null } = { data: null };

jest.mock('@/player/store', () => ({
  getPlayerSnapshot: () => mockPlayer.data,
  updatePlayer: (recipe: (current: PlayerData, now: number) => PlayerData) => {
    const current = mockPlayer.data;
    if (current === null) {
      return false;
    }
    const next = recipe(current, Date.now());
    mockPlayer.data = next;
    return next !== current;
  },
}));

function player(coins: number, lives: number): PlayerData {
  return {
    schemaVersion: 3,
    displayName: 'Tester',
    coins,
    currentLevel: 1,
    bestStars: {},
    lives,
    livesUpdatedAt: Date.now(),
    settings: { sound: false, music: false, vibration: false },
    noAds: false,
    piggyCoins: 0,
    prompts: { ...DEFAULT_PROMPTS },
    rewards: { ...DEFAULT_REWARDS },
    createdAt: 0,
    updatedAt: 0,
  };
}

describe('remote settings consumers (T12)', () => {
  it('session free undos and undo cost follow the settings', () => {
    expect(getFreeUndosLeft(0)).toBe(1);
    expect(getFreeUndosLeft(1)).toBe(0);
    expect(getUndoCost(0)).toBe(0);
    expect(getUndoCost(1)).toBe(7);
    expect(getUndoCost(5)).toBe(7);
  });

  it('the undo badge and label follow the settings', () => {
    expect(undoBadge(0)).toEqual({ text: '1 FREE', isPrice: false });
    expect(undoAccessibilityLabel(0)).toBe('Undo, 1 free left');
    expect(undoBadge(1)).toEqual({ text: '7', isPrice: true });
    expect(undoAccessibilityLabel(1)).toBe('Undo, 7 coins');
  });

  it('the add bottle badge and label follow the settings', () => {
    expect(addBottleBadge(0)).toEqual({ text: '1,250', isPrice: true });
    expect(addBottleAccessibilityLabel(0)).toBe('Add Bottle, 1,250 coins');
    expect(addBottleBadge(1)).toEqual({ text: 'USED', isPrice: false });
  });

  it('the NEED COINS message follows the settings', () => {
    expect(notEnoughCoinsMessage('undo', 3)).toBe(
      'Undo costs 7 coins. You have 3. Reset is always free.',
    );
    expect(notEnoughCoinsMessage('addBottle', 1000)).toBe(
      'Add Bottle costs 1,250 coins. You have 1,000. Reset is always free.',
    );
  });

  it('level rewards follow the settings, by tier and on bonus levels', () => {
    expect(getLevelReward({ tier: 'easy', isBonus: false })).toBe(11);
    expect(getLevelReward({ tier: 'medium', isBonus: false })).toBe(22);
    expect(getLevelReward({ tier: 'hard', isBonus: true })).toBe(38);
    expect(getLevelReward({ tier: 'pro', isBonus: true })).toBe(49);
    expect(getWinCoins({ tier: 'pro', isBonus: false }, false)).toBe(44);
    expect(getWinCoins({ tier: 'pro', isBonus: false }, true)).toBe(0);
  });

  it('the NO MOVES LEFT add bottle option follows the settings', () => {
    expect(stuckAddBottleOption({ canAddBottle: true, bottlesAdded: 0, coins: 1249 })).toEqual({
      badge: { text: '1,250', isPrice: true },
      accessibilityLabel: 'Add Bottle, 1,250 coins, not enough coins',
      disabled: true,
      cost: 1250,
    });
    expect(stuckAddBottleOption({ canAddBottle: true, bottlesAdded: 0, coins: 1250 })).toEqual({
      badge: { text: '1,250', isPrice: true },
      accessibilityLabel: 'Add Bottle, 1,250 coins',
      disabled: false,
      cost: 1250,
    });
  });

  it('the refill state and label follow the settings', () => {
    const status = { lives: 0, nextLifeInMs: 1000 };
    expect(getRefillState(status, 90)).toBe('affordable');
    expect(getRefillState(status, 89)).toBe('short');
    expect(refillAccessibilityLabel('affordable')).toBe('Refill all hearts for 90 coins');
    expect(refillAccessibilityLabel('short')).toBe(
      'Refill all hearts for 90 coins, not enough coins',
    );
  });

  it('buyLivesRefill spends the settings refill price', () => {
    mockPlayer.data = player(100, 0);
    expect(buyLivesRefill()).toBe(true);
    expect(mockPlayer.data.coins).toBe(10);
    expect(mockPlayer.data.lives).toBe(5);
  });

  it('buyLivesRefill spends nothing when short of the settings price', () => {
    mockPlayer.data = player(89, 0);
    expect(buyLivesRefill()).toBe(false);
    expect(mockPlayer.data.coins).toBe(89);
    expect(mockPlayer.data.lives).toBe(0);
  });
});
