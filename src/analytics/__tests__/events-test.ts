import { failReasonParam, helperKindParam, settingValueParam } from '@/analytics/events';

describe('event parameter mappers (T7)', () => {
  it('maps fail reasons', () => {
    expect(failReasonParam('gaveUp')).toBe('gave_up');
    expect(failReasonParam('timeout')).toBe('timeout');
  });

  it('maps helper kinds', () => {
    expect(helperKindParam('undo')).toBe('undo');
    expect(helperKindParam('addBottle')).toBe('add_bottle');
    expect(helperKindParam('reset')).toBe('reset');
  });

  it('maps setting values', () => {
    expect(settingValueParam(true)).toBe('on');
    expect(settingValueParam(false)).toBe('off');
  });
});
