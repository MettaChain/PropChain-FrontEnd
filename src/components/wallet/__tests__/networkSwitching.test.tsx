import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NetworkSwitcher } from '@/components/NetworkSwitcher';

const mockSwitchChain = jest.fn();
const mockGetChainColor = jest.fn(() => '#8247E5');
const mockGetChainName = jest.fn((id: number) => (id === 137 ? 'Polygon' : 'Ethereum'));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) =>
      ({
        'networkSwitcher.selectNetwork': 'Select Network',
        'networkSwitcher.switchingNetwork': 'Switching network...',
      })[key] ?? key,
  }),
}));

jest.mock('@/store/walletStore', () => ({
  useWalletStore: jest.fn(),
}));

jest.mock('@/providers/ChainAwareProvider', () => ({
  useChain: () => ({
    currentChain: 1,
    chainConfig: { name: 'Ethereum', color: '#627EEA' },
    switchChain: mockSwitchChain,
    getChainName: mockGetChainName,
    getChainColor: mockGetChainColor,
  }),
}));

jest.mock('@/config/chains', () => ({
  SUPPORTED_CHAINS: [
    { id: 1, name: 'Ethereum', nativeCurrency: { symbol: 'ETH' } },
    { id: 137, name: 'Polygon', nativeCurrency: { symbol: 'MATIC' } },
  ],
  toChainId: (id: number) => (id === 1 || id === 137 ? id : undefined),
}));

jest.mock('@/utils/logger', () => ({
  logger: { error: jest.fn() },
}));

const { useWalletStore } = require('@/store/walletStore') as { useWalletStore: jest.Mock };
const { logger } = require('@/utils/logger') as { logger: { error: jest.Mock } };

describe('NetworkSwitcher states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useWalletStore.mockReturnValue({ isSwitchingNetwork: false });
  });

  it('opens the network menu and switches to another chain', async () => {
    mockSwitchChain.mockResolvedValue(undefined);
    render(<NetworkSwitcher />);

    const trigger = screen.getByTestId('network-switcher');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    const ethereum = screen.getByRole('menuitem', { name: /ethereum/i });
    const polygon = screen.getByRole('menuitem', { name: /polygon/i });
    expect(ethereum).toBeDisabled();
    expect(polygon).toBeEnabled();

    fireEvent.click(polygon);

    await waitFor(() => expect(mockSwitchChain).toHaveBeenCalledWith(137));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('shows an alert when switching networks fails', async () => {
    mockSwitchChain.mockRejectedValue(new Error('rejected'));
    render(<NetworkSwitcher />);

    fireEvent.click(screen.getByTestId('network-switcher'));
    fireEvent.click(screen.getByRole('menuitem', { name: /polygon/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to switch network. Please try again.',
    );
    expect(logger.error).toHaveBeenCalled();
  });

  it('disables the switcher and exposes a switching label while a switch is in progress', () => {
    useWalletStore.mockReturnValue({ isSwitchingNetwork: true });
    render(<NetworkSwitcher />);

    const trigger = screen.getByTestId('network-switcher');
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveAttribute('aria-label', 'Switching network...');
  });

  it('closes the menu and returns focus to the trigger on Escape', () => {
    render(<NetworkSwitcher />);

    const trigger = screen.getByTestId('network-switcher');
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
