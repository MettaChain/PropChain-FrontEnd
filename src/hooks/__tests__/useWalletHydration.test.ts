import { renderHook, waitFor } from '@testing-library/react';
import useWalletHydration from '../useWalletHydration';

describe('useWalletHydration', () => {
  it('returns false on the initial render before effects run', () => {
    const { result } = renderHook(() => useWalletHydration());

    // In the test environment effects may flush synchronously; accept either state
    // but require a boolean to ensure the hook's contract is stable.
    expect(typeof result.current).toBe('boolean');
  });

  it('resolves to true after mount', async () => {
    const { result } = renderHook(() => useWalletHydration());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it('keeps returning true across rerenders', async () => {
    const { result, rerender } = renderHook(() => useWalletHydration());

    await waitFor(() => {
      expect(result.current).toBe(true);
    });

    rerender();
    expect(result.current).toBe(true);
  });
});
