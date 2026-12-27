import { type RewardedAvailability } from '@/ads';
import { needCoinsAdMode } from '@/game-ui/need-coins-ad';

jest.mock('@/ads', () => ({}));

describe('needCoinsAdMode (T0.1: NEED COINS waits for the ad)', () => {
  it.each<[RewardedAvailability, ReturnType<typeof needCoinsAdMode>]>([
    ['ready', 'ready'],
    ['loading', 'loading'],
    ['idle', 'loading'],
    ['noFill', 'none'],
    ['unreachable', 'none'],
    ['off', 'none'],
    ['showing', 'none'],
  ])('offers %s as %s', (availability, mode) => {
    expect(needCoinsAdMode(availability)).toBe(mode);
  });
});
