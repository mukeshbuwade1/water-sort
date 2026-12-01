import {
  cleanDetail,
  parseLaunchDetails,
  readLaunchDetails,
} from '../../web/assets/js/metadata.js';

function fakeWindow(hash, saved = null) {
  const store = new Map(saved === null ? [] : [['water-sort:launch-details', saved]]);
  const win = {
    location: { hash, pathname: '/feedback', search: '' },
    history: { replaceState: jest.fn() },
    sessionStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
  };
  return { win, store };
}

describe('parseLaunchDetails', () => {
  it('keeps known keys and decodes values', () => {
    expect(parseLaunchDetails('#appVersion=1.4.0&device=Pixel%208&network=wifi')).toEqual({
      appVersion: '1.4.0',
      device: 'Pixel 8',
      network: 'wifi',
    });
  });

  it('drops unknown keys, empty values and repeated keys', () => {
    expect(parseLaunchDetails('#token=abc&level=&pid=first&pid=second&os=android')).toEqual({
      pid: 'first',
      os: 'android',
    });
  });

  it('returns nothing for an empty or missing hash', () => {
    expect(parseLaunchDetails('')).toEqual({});
    expect(parseLaunchDetails(undefined)).toEqual({});
  });
});

describe('cleanDetail', () => {
  it('removes control characters and trims', () => {
    expect(cleanDetail('  Pixel\u0000 8\n ')).toBe('Pixel 8');
  });

  it('stops at the limit without splitting a character', () => {
    const value = cleanDetail(`${'a'.repeat(99)}😀`);
    expect(value).toBe('a'.repeat(99));
    expect(cleanDetail('x'.repeat(150))).toHaveLength(100);
  });
});

describe('readLaunchDetails', () => {
  it('reads the link, clears it from the address bar and keeps it for the tab', () => {
    const { win, store } = fakeWindow('#level=12&screen=game');
    expect(readLaunchDetails(win)).toEqual({ level: '12', screen: 'game' });
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/feedback');
    expect(JSON.parse(store.get('water-sort:launch-details'))).toEqual({
      level: '12',
      screen: 'game',
    });
  });

  it('falls back to the details kept for the tab', () => {
    const { win } = fakeWindow('', JSON.stringify({ level: '12', bad: 'x' }));
    expect(readLaunchDetails(win)).toEqual({ level: '12' });
    expect(win.history.replaceState).not.toHaveBeenCalled();
  });

  it('leaves in-page anchors alone', () => {
    const { win } = fakeWindow('#main');
    expect(readLaunchDetails(win)).toEqual({});
    expect(win.history.replaceState).not.toHaveBeenCalled();
  });
});
