import { continueAfter, goHome, openCoinShop, type PlayRouter } from '@/game-ui/play-navigation';
import { MAX_LEVEL } from '@/utils/level';

type FakeRouter = { [K in keyof PlayRouter]: jest.Mock };

/** A router with only the three methods the play screen uses, none bound to a navigation tree. */
function fakeRouter(): FakeRouter {
  return { dismissTo: jest.fn(), push: jest.fn(), replace: jest.fn() };
}

describe('goHome', () => {
  it('dismisses to Home once and does nothing else', () => {
    const router = fakeRouter();
    goHome(router);
    expect(router.dismissTo).toHaveBeenCalledTimes(1);
    expect(router.dismissTo).toHaveBeenCalledWith('/');
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('openCoinShop', () => {
  it('pushes the coin shop once and does nothing else', () => {
    const router = fakeRouter();
    openCoinShop(router);
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/coin-shop');
    expect(router.dismissTo).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('continueAfter', () => {
  it('replaces level 1 with level 2', () => {
    const router = fakeRouter();
    continueAfter(router, 1);
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/play/[level]',
      params: { level: '2' },
    });
    expect(router.dismissTo).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('replaces the second-to-last level with the last one', () => {
    const router = fakeRouter();
    continueAfter(router, MAX_LEVEL - 1);
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/play/[level]',
      params: { level: String(MAX_LEVEL) },
    });
    expect(String(MAX_LEVEL)).toBe('9999');
    expect(router.dismissTo).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('goes Home after the last level instead of opening another', () => {
    const router = fakeRouter();
    continueAfter(router, MAX_LEVEL);
    expect(router.dismissTo).toHaveBeenCalledTimes(1);
    expect(router.dismissTo).toHaveBeenCalledWith('/');
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});
