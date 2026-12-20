import { renderHook, act } from '@testing-library/react';
import { useTransaction } from '../useTransaction';
import { useTransactionStore } from '@/store/transactionStore';
import { useWalletStore } from '@/store/walletStore';
import { useSecureTransaction } from '@/hooks/useSecureTransaction';
import { toast } from 'sonner';

jest.mock('@/store/transactionStore', () => ({
  useTransactionStore: jest.fn(),
}));

jest.mock('@/store/walletStore', () => ({
  useWalletStore: jest.fn(),
}));

jest.mock('@/hooks/useSecureTransaction', () => ({
  useSecureTransaction: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('@/utils/logger', () => ({
  logger: {
    error: jest.fn(),
  },
}));

jest.mock('@/utils/errorHandling', () => ({
  getFriendlyWeb3ErrorMessage: jest.fn((err: unknown) =>
    err instanceof Error ? err.message : 'friendly error'
  ),
}));

const mockUseTransactionStore = useTransactionStore as unknown as jest.Mock;
const mockUseWalletStore = useWalletStore as unknown as jest.Mock;
const mockUseSecureTransaction = useSecureTransaction as unknown as jest.Mock;

describe('useTransaction', () => {
  const addTransaction = jest.fn();
  const signAndVerifyTransaction = jest.fn();
  const broadcastTransaction = jest.fn();
  const validateTransaction = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseTransactionStore.mockReturnValue({ addTransaction });
    mockUseWalletStore.mockReturnValue({ address: '0xabc', chainId: 1 });
    mockUseSecureTransaction.mockReturnValue({
      signAndVerifyTransaction,
      broadcastTransaction,
      validateTransaction,
    });
    validateTransaction.mockReturnValue({ isValid: true, warnings: [] });
  });

  it('shows an error and does not queue when wallet is disconnected', async () => {
    mockUseWalletStore.mockReturnValue({ address: null, chainId: 1 });
    const { result } = renderHook(() => useTransaction());

    await act(async () => {
      await result.current.addTransactionToQueue({
        hash: '0xhash',
        type: 'purchase',
      });
    });

    expect(toast.error).toHaveBeenCalledWith('Wallet not connected');
    expect(addTransaction).not.toHaveBeenCalled();
  });

  it('adds a transaction to the queue for a connected wallet', async () => {
    const { result } = renderHook(() => useTransaction());

    await act(async () => {
      await result.current.addTransactionToQueue({
        hash: '0xhash',
        type: 'purchase',
        description: 'Buy property',
      });
    });

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        hash: '0xhash',
        type: 'purchase',
        chainId: 1,
        from: '0xabc',
        requiredConfirmations: 1,
        description: 'Buy property',
      })
    );
    expect(toast.info).toHaveBeenCalledWith('Transaction added to queue', {
      description: 'purchase transaction is being monitored',
    });
  });

  it('stops when secure transaction validation fails', async () => {
    validateTransaction.mockReturnValue({
      isValid: false,
      warnings: ['Bad value', 'Bad gas'],
    });

    const { result } = renderHook(() => useTransaction());

    await act(async () => {
      await result.current.addTransactionToQueue({
        hash: '0xhash',
        type: 'purchase',
        to: '0xdef',
        value: '1',
        useSecureSigning: true,
        signer: {} as never,
      });
    });

    expect(toast.error).toHaveBeenCalledWith('Transaction validation failed', {
      description: 'Bad value, Bad gas',
    });
    expect(signAndVerifyTransaction).not.toHaveBeenCalled();
    expect(addTransaction).not.toHaveBeenCalled();
  });

  it('signs, broadcasts, and queues a secure transaction', async () => {
    signAndVerifyTransaction.mockResolvedValue({ signature: 'sig' });
    broadcastTransaction.mockResolvedValue('0xbroadcasted');

    const { result } = renderHook(() => useTransaction());

    await act(async () => {
      await result.current.addTransactionToQueue({
        hash: '0xoriginal',
        type: 'transfer',
        to: '0xdef',
        value: '1',
        useSecureSigning: true,
        signer: {} as never,
      });
    });

    expect(validateTransaction).toHaveBeenCalled();
    expect(signAndVerifyTransaction).toHaveBeenCalled();
    expect(broadcastTransaction).toHaveBeenCalledWith({ signature: 'sig' }, {} as never);
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        hash: '0xbroadcasted',
        type: 'transfer',
      })
    );
  });

  it('surfaces secure transaction errors and does not queue', async () => {
    validateTransaction.mockReturnValue({ isValid: true, warnings: [] });
    signAndVerifyTransaction.mockRejectedValue(new Error('sign failed'));

    const { result } = renderHook(() => useTransaction());

    await act(async () => {
      await result.current.addTransactionToQueue({
        hash: '0xhash',
        type: 'purchase',
        to: '0xdef',
        value: '1',
        useSecureSigning: true,
        signer: {} as never,
      });
    });

    expect(toast.error).toHaveBeenCalledWith('sign failed');
    expect(addTransaction).not.toHaveBeenCalled();
  });

  it('exposes retry and cancel stubs that notify the user', () => {
    const { result } = renderHook(() => useTransaction());

    act(() => {
      result.current.retryTransaction({} as never);
      result.current.cancelTransaction('tx-1');
    });

    expect(toast.info).toHaveBeenCalledWith(
      'Retry functionality needs to be implemented for each transaction type'
    );
    expect(toast.info).toHaveBeenCalledWith(
      'Transaction cancellation needs to be implemented'
    );
  });
});
