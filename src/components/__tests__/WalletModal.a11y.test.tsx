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
    render(<WalletModal isOpen onClose={jest.fn()} />);
    const options = screen
      .getAllByRole('button')
      .filter((button) => /connect with/i.test(button.getAttribute('aria-label') || ''));

    // Wallet options are real buttons inside the labelled list.
    expect(options.length).toBeGreaterThan(0);
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(options.length);
    options.forEach((option) => {
      expect(option).toHaveAttribute('type', 'button');
      expect(option).toHaveAccessibleName(/connect with/i);
    });
  });
});
