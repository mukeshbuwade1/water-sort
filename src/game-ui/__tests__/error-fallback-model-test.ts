import { ERROR_FALLBACK_TEXT } from '@/game-ui/error-fallback-model';

describe('error fallback text', () => {
  it('says what happened and offers a retry', () => {
    expect(ERROR_FALLBACK_TEXT.title).toBe('Something went wrong');
    expect(ERROR_FALLBACK_TEXT.retry).toBe('Try again');
    expect(ERROR_FALLBACK_TEXT.body).toContain('Please try again');
  });
});
