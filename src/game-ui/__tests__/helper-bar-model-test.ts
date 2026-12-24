import {
  addBottleAccessibilityLabel,
  addBottleBadge,
  addBottleCorner,
  getHintCost,
  type HelperBadge,
  hintAccessibilityLabel,
  hintCorner,
  isHintViaAd,
  isUndoViaAd,
  notEnoughCoinsMessage,
  payForHelper,
  RESET_ACCESSIBILITY_LABEL,
  undoAccessibilityLabel,
  undoBadge,
  undoCorner,
} from '@/game-ui/helper-bar-model';

describe('undo badge and label (Table H)', () => {
  it.each<[number, HelperBadge, string]>([
    [0, { text: '3 free', isPrice: false }, 'Undo, 3 free left'],
    [1, { text: '2 free', isPrice: false }, 'Undo, 2 free left'],
    [2, { text: '1 free', isPrice: false }, 'Undo, 1 free left'],
    [3, { text: '50', isPrice: true }, 'Undo, 50 coins'],
    [8, { text: '50', isPrice: true }, 'Undo, 50 coins'],
  ])('after the player has used %i free undos', (freeUndosUsed, badge, label) => {
    expect(undoBadge(freeUndosUsed)).toEqual(badge);
    expect(undoAccessibilityLabel(freeUndosUsed)).toBe(label);
  });
});

describe('reset label (Table H)', () => {
  it('is always free', () => {
    expect(RESET_ACCESSIBILITY_LABEL).toBe('Reset, free');
  });
});

describe('undo paid by a rewarded ad when short of coins', () => {
  it.each<[number, number, 'unavailable' | 'idle' | 'loading' | 'ready' | 'showing', boolean]>([
    [3, 0, 'ready', true],
    [3, 49, 'ready', true],
    [3, 50, 'ready', false],
    [2, 0, 'ready', false],
    [3, 0, 'loading', false],
    [3, 0, 'unavailable', false],
  ])(
    'after %i free undos with %i coins and the ad %s: %s',
    (freeUndosUsed, coins, rewarded, expected) => {
      expect(isUndoViaAd({ freeUndosUsed, coins, rewarded })).toBe(expected);
    },
  );

  it('says Watch ad once the free undos are used', () => {
    expect(undoBadge(3, true)).toEqual({ text: 'Watch ad', isPrice: false });
    expect(undoAccessibilityLabel(3, true)).toBe('Undo, watch an ad');
  });
});

describe('helper corners', () => {
  it.each([
    [0, false, { kind: 'count', text: '3' }],
    [2, false, { kind: 'count', text: '1' }],
    [3, false, { kind: 'price', text: '50' }],
    [3, true, { kind: 'ad' }],
  ])('undo after %i free undos, via ad %s', (freeUndosUsed, viaAd, expected) => {
    expect(undoCorner(freeUndosUsed, viaAd)).toEqual(expected);
  });

  it.each([
    [0, { kind: 'ad' }],
    [1, { kind: 'used' }],
  ])('add bottle after %i added', (bottlesAdded, expected) => {
    expect(addBottleCorner(bottlesAdded)).toEqual(expected);
  });
});

describe('add bottle badge and label (Table H): always an ad, never coins', () => {
  it.each<[number, HelperBadge, string]>([
    [0, { text: 'Watch ad', isPrice: false }, 'Add Bottle, watch an ad'],
    [1, { text: 'Used', isPrice: false }, 'Add Bottle, used'],
    [2, { text: 'Used', isPrice: false }, 'Add Bottle, used'],
  ])('after %i added', (bottlesAdded, badge, label) => {
    expect(addBottleBadge(bottlesAdded)).toEqual(badge);
    expect(addBottleAccessibilityLabel(bottlesAdded)).toBe(label);
  });
});

describe('notEnoughCoinsMessage (Table H)', () => {
  it.each<['undo' | 'hint', number, string]>([
    ['undo', 4, 'Undo costs 50 coins. You have 4. Reset is always free.'],
    ['undo', 49, 'Undo costs 50 coins. You have 49. Reset is always free.'],
    ['hint', 0, 'Hint costs 90 coins. You have 0. Reset is always free.'],
  ])('%s with %i coins', (helper, coins, expected) => {
    expect(notEnoughCoinsMessage(helper, coins)).toBe(expected);
  });

  it('groups the balance in thousands', () => {
    expect(notEnoughCoinsMessage('undo', 1234)).toBe(
      'Undo costs 50 coins. You have 1,234. Reset is always free.',
    );
  });
});

describe('payForHelper', () => {
  it('applies a free helper without spending', () => {
    const spend = jest.fn((_amount: number) => true);
    expect(payForHelper(0, spend)).toBe(true);
    expect(spend).not.toHaveBeenCalled();
  });

  it('spends the cost once and applies when the spend succeeds', () => {
    const spend = jest.fn((_amount: number) => true);
    expect(payForHelper(10, spend)).toBe(true);
    expect(spend).toHaveBeenCalledTimes(1);
    expect(spend).toHaveBeenCalledWith(10);
  });

  it('reports a failed spend', () => {
    const spend = jest.fn((_amount: number) => false);
    expect(payForHelper(100, spend)).toBe(false);
    expect(spend).toHaveBeenCalledTimes(1);
    expect(spend).toHaveBeenCalledWith(100);
  });
});

describe('hint price, label and corner', () => {
  it('costs 90 coins, shown as a price', () => {
    expect(getHintCost()).toBe(90);
    expect(hintAccessibilityLabel()).toBe('Hint, 90 coins');
    expect(hintCorner()).toEqual({ kind: 'price', text: '90' });
  });

  it('says watch an ad when an ad pays for it', () => {
    expect(hintAccessibilityLabel(true)).toBe('Hint, watch an ad');
    expect(hintCorner(true)).toEqual({ kind: 'ad' });
  });

  it.each<[number, 'unavailable' | 'loading' | 'ready', boolean]>([
    [89, 'ready', true],
    [90, 'ready', false],
    [0, 'loading', false],
    [0, 'unavailable', false],
  ])('with %i coins and the ad %s, via ad is %s', (coins, rewarded, expected) => {
    expect(isHintViaAd({ coins, rewarded })).toBe(expected);
  });

  it('names Hint in the need-coins message', () => {
    expect(notEnoughCoinsMessage('hint', 10)).toBe(
      'Hint costs 90 coins. You have 10. Reset is always free.',
    );
  });
});
