import { renderHook, waitFor } from '@testing-library/react';
import { useGasPrice } from '../useGasPrice';
import { useGasPriceStore } from '@/store/gasPriceStore';
import { useTransactionStore } from '@/store/transactionStore';
import { logger } from '@/utils/logger';

jest.mock('@/store/gasPriceStore', () => ({
  useGasPriceStore: jest.fn(),
}));

jest.mock('@/store/transactionStore', () => ({
  useTransactionStore: jest.fn(),
}));

jest.mock('@/utils/logger', () => ({
  logger: {
    warn: jest.fn(),
  },
}));

const mockUseGasPriceStore = useGasPriceStore as unknown as jest.Mock;
const mockUseTransactionStore = useTransactionStore as unknown as jest.Mock;
const mockLoggerWarn = logger.warn as jest.Mock;

const originalApiKey = process.env.NEXT_PUBLIC_ETHERSCAN_API_KEY;

function setStoreState(pendingCount = 0) {
  const setGasPrice = jest.fn();
  mockUseGasPriceStore.mockReturnValue({ setGasPrice });
  mockUseTransactionStore.mockImplementation(
    (selector: (s: { pendingTransactions: unknown[] }) => unknown) =>
      selector({ pendingTransactions: Array.from({ length: pendingCount }) })
  );
  return { setGasPrice };
}

describe('useGasPrice', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NEXT_PUBLIC_ETHERSCAN_API_KEY = 'test-api-key';
    global.fetch = jest.fn() as unknown as typeof fetch;
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_ETHERSCAN_API_KEY = originalApiKey;
  });

  it('skips polling and logs a warning when the API key is missing', () => {
    delete process.env.NEXT_PUBLIC_ETHERSCAN_API_KEY;
    setStoreState(0);

    renderHook(() => useGasPrice());

    expect(mockLoggerWarn).toHaveBeenCalledWith(
      'NEXT_PUBLIC_ETHERSCAN_API_KEY is not set; skipping gas price polling'
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('fetches once on mount and stores a valid gas price', async () => {
    const { setGasPrice } = setStoreState(0);
    (global.fetch as jest.Mock).mockResolvedValue({
      json: async () => ({ result: { ProposeGasPrice: '25' } }),
    });

    renderHook(() => useGasPrice());

    await waitFor(() => {
      expect(setGasPrice).toHaveBeenCalledWith(25);
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous estimate when the API returns a non-numeric value', async () => {
    const { setGasPrice } = setStoreState(0);
    (global.fetch as jest.Mock).mockResolvedValue({
      json: async () => ({ result: { ProposeGasPrice: 'n/a' } }),
    });

    renderHook(() => useGasPrice());

    await waitFor(() => {
      expect(mockLoggerWarn).toHaveBeenCalledWith(
        'Gas price API returned a non-numeric value; keeping previous estimate'
      );
    });

    expect(setGasPrice).not.toHaveBeenCalled();
  });

  it('logs and keeps the previous estimate when the request fails', async () => {
    const { setGasPrice } = setStoreState(0);
    const error = new Error('network down');
    (global.fetch as jest.Mock).mockRejectedValue(error);

    renderHook(() => useGasPrice());

    await waitFor(() => {
      expect(mockLoggerWarn).toHaveBeenCalledWith(
        'Failed to fetch gas price, keeping previous estimate',
        { error }
      );
    });

    expect(setGasPrice).not.toHaveBeenCalled();
  });

  it('does not fetch when the document is hidden', async () => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    setStoreState(0);
    (global.fetch as jest.Mock).mockResolvedValue({
      json: async () => ({ result: { ProposeGasPrice: '30' } }),
    });

    renderHook(() => useGasPrice());

    await Promise.resolve();
    await Promise.resolve();

    expect(global.fetch).not.toHaveBeenCalled();
  });
});
