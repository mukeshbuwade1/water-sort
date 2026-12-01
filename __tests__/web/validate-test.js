import {
  checkEmail,
  validateDeletionRequest,
  validateReport,
} from '../../web/assets/js/validate.js';

const goodFeedback = { category: 'idea', message: 'More colours please!', email: '', rating: '4' };

describe('validateReport', () => {
  it('accepts good feedback and cleans the values', () => {
    const { values, errors } = validateReport('feedback', {
      ...goodFeedback,
      message: '  More colours please!  ',
    });
    expect(errors).toEqual({});
    expect(values).toEqual({
      category: 'idea',
      message: 'More colours please!',
      email: null,
      rating: 4,
    });
  });

  it('ignores the rating on bug reports', () => {
    const { values, errors } = validateReport('bug', {
      ...goodFeedback,
      category: 'crash',
      rating: '4',
    });
    expect(errors).toEqual({});
    expect(values.rating).toBeNull();
  });

  it('treats a missing rating as none', () => {
    expect(validateReport('feedback', { ...goodFeedback, rating: '' }).values.rating).toBeNull();
  });

  it.each([
    ['category', { category: 'crash' }],
    ['category', { category: '' }],
    ['message', { message: 'short' }],
    ['message', { message: 'x'.repeat(2001) }],
    ['email', { email: 'not-an-email' }],
    ['rating', { rating: '9' }],
  ])('flags %s', (field, overrides) => {
    const { errors } = validateReport('feedback', { ...goodFeedback, ...overrides });
    expect(Object.keys(errors)).toEqual([field]);
  });
});

describe('checkEmail', () => {
  it('allows empty and valid emails', () => {
    expect(checkEmail('  ')).toEqual({ email: null, error: '' });
    expect(checkEmail(' sam@example.com ')).toEqual({ email: 'sam@example.com', error: '' });
  });

  it('rejects malformed and overlong emails', () => {
    expect(checkEmail('sam@example').error).not.toBe('');
    expect(checkEmail(`${'a'.repeat(250)}@b.co`).error).not.toBe('');
  });
});

describe('validateDeletionRequest', () => {
  it('accepts a Firebase-style player ID', () => {
    const { values, errors } = validateDeletionRequest({
      playerId: ' Abc123Def456Ghi789Jkl012Mno3 ',
      email: '',
      reason: '',
    });
    expect(errors).toEqual({});
    expect(values).toEqual({ playerId: 'Abc123Def456Ghi789Jkl012Mno3', email: null, reason: null });
  });

  it('rejects bad player IDs and long reasons', () => {
    const { errors } = validateDeletionRequest({
      playerId: 'abc/123',
      email: '',
      reason: 'x'.repeat(501),
    });
    expect(Object.keys(errors).sort()).toEqual(['playerId', 'reason']);
  });
});
