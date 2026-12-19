import { act, renderHook, waitFor } from '@testing-library/react';
import { useOnlineStatus } from '../useOnlineStatus';

const setNavigatorOnline = (value: boolean) => {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value,
  });
};

describe('useOnlineStatus', () => {
  beforeEach(() => {
    setNavigatorOnline(true);
  });

  it('returns true by default when the browser is online', async () => {
    setNavigatorOnline(true);

    const { result } = renderHook(() => useOnlineStatus());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it('reflects an offline browser state on mount', async () => {
    setNavigatorOnline(false);

    const { result } = renderHook(() => useOnlineStatus());

    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });

  it('updates to false when the browser goes offline', async () => {
    setNavigatorOnline(true);
    const { result } = renderHook(() => useOnlineStatus());

    await act(async () => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    expect(result.current).toBe(false);
  });

  it('updates to true when the browser comes back online', async () => {
    setNavigatorOnline(false);
    const { result } = renderHook(() => useOnlineStatus());

    await act(async () => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    expect(result.current).toBe(true);
  });

  it('cleans up event listeners on unmount', () => {
    const addSpy = jest.spyOn(window, 'addEventListener');
    const removeSpy = jest.spyOn(window, 'removeEventListener');

    const { unmount } = renderHook(() => useOnlineStatus());

    expect(addSpy).toHaveBeenCalledWith('online', expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith('offline', expect.any(Function));

    unmount();

    expect(removeSpy).toHaveBeenCalledWith('online', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('offline', expect.any(Function));

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
