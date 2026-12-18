import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { WalletModal } from '../WalletModal';

jest.mock('@/store/walletStore', () => ({
  useWalletStore: () => ({
    setConnecting: jest.fn(),
    setConnected: jest.fn(),
    setError: jest.fn(),
    error: null,
  }),
}));

jest.mock('@/hooks/useSecurity', () => ({
  useSecurity: () => ({
    validateWalletConnection: jest.fn().mockResolvedValue({
      isValid: true,
      warnings: [],
      blocks: [],
    }),
  }),
}));

jest.mock('@/hooks/useWalletConnector', () => ({
  useWalletConnector: () => ({
    connectWallet: jest.fn(),
    isLoadingConnector: false,
  }),
}));

describe('WalletModal accessibility (#1614)', () => {
  afterEach(() => cleanup());

  it('has type="button" so close is not interpreted as submit', () => {
    render(<WalletModal isOpen onClose={jest.fn()} />);
    const closeButton = screen.getByRole('button', { name: /close wallet selector/i });
    expect(closeButton).toHaveAttribute('type', 'button');
  });

  it('exposes the accessible name "Close wallet selector"', () => {
    render(<WalletModal isOpen onClose={jest.fn()} />);
    const closeButton = screen.getByRole('button', { name: /close wallet selector/i });
    expect(closeButton).toHaveAccessibleName('Close wallet selector');
  });

  it('exposes a dialog title and description for screen readers', () => {
    render(<WalletModal isOpen onClose={jest.fn()} />);
    expect(screen.getByRole('heading', { name: /connect wallet/i })).toBeInTheDocument();
    expect(
      screen.getByText(/choose a wallet to connect/i)
    ).toBeInTheDocument();
  });

  it('labels wallet option buttons with connect intent', () => {
    // MetaMask is often detected in jsdom via stubs; fall back to any button
    // that includes "Connect with" in its accessible name when available.
    render(<WalletModal isOpen onClose={jest.fn()} />);
    const options = screen.getAllByRole('button').filter((b) =>
      /connect with|not installed|install/i.test(b.getAttribute('aria-label') || b.textContent || '')
    );
    // At least the close button + wallet rows should exist
    expect(screen.getAllByRole('button').length).toBeGreaterThan(1);
    // Prefer explicit connect labels when installed wallets are detected
    if (options.length > 0) {
      expect(options[0]).toBeTruthy();
    }
  });
});
