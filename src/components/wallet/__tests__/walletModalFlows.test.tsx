import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WalletModal } from '@/components/wallet';

jest.mock('@/store/walletStore', () => ({
  useWalletStore: jest.fn(),
}));

jest.mock('@/hooks/useSecurity', () => ({
  useSecurity: jest.fn(),
}));

jest.mock('@/hooks/useWalletConnector', () => ({
  useWalletConnector: jest.fn(),
}));

jest.mock('@/config/chains', () => ({
  toChainId: (chainId: number) => (chainId === 1 || chainId === 137 ? chainId : undefined),
}));

jest.mock('@/utils/errorHandling', () => ({
  getWalletErrorMessage: (error: unknown) =>
    error instanceof Error ? error.message : 'Unknown wallet error',
}));

const { useWalletStore } = require('@/store/walletStore') as { useWalletStore: jest.Mock };
const { useSecurity } = require('@/hooks/useSecurity') as { useSecurity: jest.Mock };
const { useWalletConnector } = require('@/hooks/useWalletConnector') as {
  useWalletConnector: jest.Mock;
};

const ADDRESS = '0x1234567890123456789012345678901234567890';

describe('WalletModal connect flows', () => {
  const onClose = jest.fn();
  const setConnecting = jest.fn();
  const setConnected = jest.fn();
  const setError = jest.fn();
  const connectWallet = jest.fn();
  const validateWalletConnection = jest.fn();

  const store: {
    error: string | null;
    setConnecting: jest.Mock;
    setConnected: jest.Mock;
    setError: jest.Mock;
  } = {
    error: null,
    setConnecting,
    setConnected,
    setError,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    store.error = null;
    setError.mockImplementation((value: string | null) => {
      store.error = value;
    });
    useWalletStore.mockReturnValue(store);
    useSecurity.mockReturnValue({ validateWalletConnection });
    useWalletConnector.mockReturnValue({ connectWallet, isLoadingConnector: false });
    Object.defineProperty(window, 'ethereum', {
      value: { isMetaMask: true, isCoinbaseWallet: false },
      writable: true,
    });
  });

  it('connects MetaMask and closes the modal on success', async () => {
    connectWallet.mockResolvedValue({ address: ADDRESS, chainId: 1 });
    validateWalletConnection.mockResolvedValue({ isValid: true, warnings: [], blocks: [] });

    render(<WalletModal isOpen onClose={onClose} />);

    fireEvent.click(
      screen.getByRole('button', { name: /connect with metamask/i }),
    );

    await waitFor(() => {
      expect(setConnected).toHaveBeenCalledWith(ADDRESS, 'metamask', 1);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(setConnecting).toHaveBeenLastCalledWith(false);
  });

  it('keeps the modal open and shows the error when the user rejects', async () => {
    connectWallet.mockRejectedValue(new Error('User rejected the request'));

    render(<WalletModal isOpen onClose={onClose} />);

    fireEvent.click(
      screen.getByRole('button', { name: /connect with metamask/i }),
    );

    await waitFor(() => {
      expect(screen.getAllByText(/user rejected the request/i).length).toBeGreaterThan(0);
    });
    expect(setConnected).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('blocks the connection when security validation fails', async () => {
    connectWallet.mockResolvedValue({ address: ADDRESS, chainId: 1 });
    validateWalletConnection.mockResolvedValue({
      isValid: false,
      warnings: [],
      blocks: ['Address is blacklisted'],
    });

    render(<WalletModal isOpen onClose={onClose} />);

    fireEvent.click(
      screen.getByRole('button', { name: /connect with metamask/i }),
    );

    await waitFor(() => {
      expect(screen.getAllByText('Connection Blocked').length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Address is blacklisted/).length).toBeGreaterThan(0);
    });
    expect(setConnected).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('reports an error when the wallet is on an unsupported network', async () => {
    connectWallet.mockResolvedValue({ address: ADDRESS, chainId: 999 });
    validateWalletConnection.mockResolvedValue({ isValid: true, warnings: [], blocks: [] });

    render(<WalletModal isOpen onClose={onClose} />);

    fireEvent.click(
      screen.getByRole('button', { name: /connect with metamask/i }),
    );

    await waitFor(() => {
      expect(setError).toHaveBeenCalledWith('Unsupported network (chain 999)');
    });
    expect(setConnected).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('offers install links for missing extensions and keeps WalletConnect usable', async () => {
    Object.defineProperty(window, 'ethereum', { value: undefined, writable: true });
    connectWallet.mockResolvedValue({ address: ADDRESS, chainId: 1 });
    validateWalletConnection.mockResolvedValue({ isValid: true, warnings: [], blocks: [] });

    render(<WalletModal isOpen onClose={onClose} />);

    expect(
      screen.getByRole('link', { name: /install metamask/i }),
    ).toHaveAttribute('href', 'https://metamask.io/download/');
    expect(
      screen.getByRole('link', { name: /install coinbase wallet/i }),
    ).toHaveAttribute('href', 'https://www.coinbase.com/wallet');

    // WalletConnect needs no extension, so it still has a connect action.
    const walletConnect = screen.getByRole('button', {
      name: /connect with walletconnect/i,
    });
    fireEvent.click(walletConnect);

    await waitFor(() => {
      expect(connectWallet).toHaveBeenCalledWith('walletconnect');
      expect(setConnected).toHaveBeenCalledWith(ADDRESS, 'walletconnect', 1);
    });
  });

  it('clears stale errors when the modal is reopened', () => {
    store.error = 'Previous error';
    render(<WalletModal isOpen={false} onClose={onClose} />);
    expect(setError).not.toHaveBeenCalledWith(null);

    render(<WalletModal isOpen onClose={onClose} />);
    expect(setError).toHaveBeenCalledWith(null);
  });
});
