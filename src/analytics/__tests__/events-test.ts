import {
  adFailReasonParam,
  failReasonParam,
  helperKindParam,
  settingValueParam,
} from '@/analytics/events';

describe('event parameter mappers (T7)', () => {
  it('maps fail reasons', () => {
    expect(failReasonParam('gaveUp')).toBe('gave_up');
    expect(failReasonParam('timeout')).toBe('timeout');
  });

  it('maps helper kinds', () => {
    expect(helperKindParam('undo')).toBe('undo');
    expect(helperKindParam('addBottle')).toBe('add_bottle');
    expect(helperKindParam('reset')).toBe('reset');
    expect(helperKindParam('hint')).toBe('hint');
  });

  it('maps setting values', () => {
    expect(settingValueParam(true)).toBe('on');
    expect(settingValueParam(false)).toBe('off');
  });
});

describe('adFailReasonParam (T10, Table E)', () => {
  it.each([
    ['no-fill', 'no_fill'],
    ['mediation-no-fill', 'no_fill'],
    ['network-error', 'network'],
    ['timeout', 'network'],
    ['internal-error', 'other'],
    ['invalid-request', 'other'],
    ['', 'other'],
    ['constructor', 'other'],
  ] as const)('maps %p to %p', (reason, expected) => {
    expect(adFailReasonParam(reason)).toBe(expected);
  });

  it('maps no reason to other', () => {
    expect(adFailReasonParam(undefined)).toBe('other');
  });
});
