import { safeLocalStorage } from '../safeLocalStorage';

describe('safeLocalStorage in non-browser environments', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
    });
  });

  it('returns safe defaults and failures when window is unavailable', () => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: undefined,
    });

    expect(safeLocalStorage.get('preference')).toBeNull();
    expect(safeLocalStorage.getJSON('preference', 'default')).toBe('default');
    expect(safeLocalStorage.has('preference')).toBe(false);
    expect(safeLocalStorage.set('preference', 'value')).toBe(false);
    expect(safeLocalStorage.remove('preference')).toBe(false);
  });
});
