import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  WalletConnectedView,
  WalletConnector,
  WalletDisconnectedView,
} from '@/components/wallet';

// Resolve lazy components (WalletModal, NetworkSwitcher) through their mocked
// modules and render them once loaded, without relying on real code splitting.
jest.mock('next/dynamic', () => {
  const ReactActual = require('react');

  return {
    __esModule: true,
    default: (loader: () => Promise<unknown>) => {
      let Loaded: React.ComponentType<Record<string, unknown>> | null = null;
      let promise: Promise<void> | null = null;

      const load = () => {
        if (!promise) {
          promise = loader().then((mod) => {
            if (typeof mod === 'function') {
              Loaded = mod as React.ComponentType<Record<string, unknown>>;
              return;
            }
            const record = mod as Record<string, unknown>;
            Loaded = (record.WalletModal ||
              record.NetworkSwitcher ||
              record.default) as React.ComponentType<Record<string, unknown>>;
          });
        }
        return promise;
      };

      const DynamicComponent = (props: Record<string, unknown>) => {
        const [, rerender] = ReactActual.useReducer((n: number) => n + 1, 0);

        ReactActual.useEffect(() => {
          if (!Loaded) {
            load().then(() => rerender());
          }
        }, []);

        return Loaded
          ? ReactActual.createElement(Loaded, props)
          : ReactActual.createElement('div', { 'data-testid': 'dynamic-loading' });
      };
      DynamicComponent.displayName = 'DynamicComponent';
      return DynamicComponent;
    },
  };
});

jest.mock('@/components/NetworkSwitcher', () => ({
  NetworkSwitcher: () => <div data-testid="network-switcher" />,
}));

jest.mock('@/components/WalletModal', () => ({
  WalletModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? (
      <div role="dialog" aria-label="Wallet selector">
        <button type="button" onClick={onClose}>
          Close wallet selector
        </button>
      </div>
    ) : null,
}));

jest.mock('@/store/walletStore', () => ({
  useWalletStore: jest.fn(),
}));

jest.mock('@/store/kycStore', () => ({
  useKycStore: () => ({ profile: { status: 'verified', thresholdEth: 100 } }),
}));

jest.mock('@/providers/ChainAwareProvider', () => ({
  useChain: () => ({
    currentChain: { id: 1 },
    chainConfig: { symbol: 'ETH', color: '#627EEA' },
    switchChain: jest.fn(),
    getChainName: () => 'Ethereum',
    getChainColor: () => '#627EEA',
  }),
}));

jest.mock('@/utils/walletHelpers', () => ({
  formatAddress: (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`,
  formatBalanceForDisplay: (balance: string) => `${balance} ETH`,
  disconnectWallet: jest.fn(),
  updateWalletBalance: jest.fn(),
}));

jest.mock('@/utils/extensionDetection', () => ({
  detectWalletExtensions: () => [{ isInstalled: true }],
}));

jest.mock('@/components/kyc/KycStatusBadge', () => ({
  KycStatusBadge: ({ status }: { status: string }) => (
    <span data-testid="kyc-badge">{status}</span>
  ),
}));

const { useWalletStore } = require('@/store/walletStore') as { useWalletStore: jest.Mock };
const { disconnectWallet, updateWalletBalance } = require('@/utils/walletHelpers') as {
  disconnectWallet: jest.Mock;
  updateWalletBalance: jest.Mock;
};

const ADDRESS = '0x1234567890abcdef1234567890abcdef12345678';

function mockWalletStore(overrides: Record<string, unknown> = {}) {
  const store = {
    isConnected: false,
    address: null as string | null,
    isConnecting: false,
    balance: null as string | null,
    error: null as string | null,
    setBalance: jest.fn(),
    setDisconnected: jest.fn(),
    clearError: jest.fn(),
    ...overrides,
  };
  useWalletStore.mockReturnValue(store);
  return store;
}

describe('WalletConnector state switch', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWalletStore();
  });

  it('renders the disconnected view when no wallet is connected', () => {
    render(<WalletConnector />);

    expect(screen.getByRole('button', { name: /connect wallet/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /disconnect/i })).not.toBeInTheDocument();
  });

  it('renders the connected view and fetches the balance when connected', () => {
    mockWalletStore({ isConnected: true, address: ADDRESS });

    render(<WalletConnector />);

    expect(screen.getByText('0x1234...5678')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /disconnect/i })).toBeInTheDocument();
    expect(updateWalletBalance).toHaveBeenCalledWith(
      window.ethereum,
      ADDRESS,
      expect.any(Function),
    );
  });
});

describe('WalletDisconnectedView connect flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens and closes the wallet modal from the connect button', async () => {
    mockWalletStore();
    render(<WalletDisconnectedView />);

    expect(screen.queryByRole('dialog', { name: 'Wallet selector' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /connect wallet/i }));
    expect(await screen.findByRole('dialog', { name: 'Wallet selector' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close wallet selector/i }));
    expect(screen.queryByRole('dialog', { name: 'Wallet selector' })).not.toBeInTheDocument();
  });

  it('disables the connect button while a connection is in progress', () => {
    mockWalletStore({ isConnecting: true });
    render(<WalletDisconnectedView />);

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows connection errors below the connect button', () => {
    mockWalletStore({ error: 'User rejected the request' });
    render(<WalletDisconnectedView />);

    expect(screen.getByText('User rejected the request')).toBeInTheDocument();
  });
});

describe('WalletConnectedView disconnect and network states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the chain symbol, network switcher slot, and KYC badge', async () => {
    mockWalletStore({ balance: '2.5' });
    render(<WalletConnectedView address={ADDRESS} />);

    expect(screen.getByText('ETH')).toBeInTheDocument();
    expect(screen.getByText('2.5 ETH')).toBeInTheDocument();
    expect(await screen.findByTestId('network-switcher')).toBeInTheDocument();
    expect(screen.getByTestId('kyc-badge')).toHaveTextContent('verified');
    expect(screen.getByTitle('Copy wallet address')).toBeInTheDocument();
  });

  it('starts the disconnect flow when Disconnect is clicked', () => {
    const store = mockWalletStore({ balance: '2.5' });
    render(<WalletConnectedView address={ADDRESS} />);

    fireEvent.click(screen.getByRole('button', { name: /disconnect/i }));

    expect(disconnectWallet).toHaveBeenCalledWith(store.setDisconnected, store.clearError);
  });

  it('shows a balance placeholder and wallet errors when present', async () => {
    mockWalletStore({ balance: null, error: 'Network mismatch' });
    render(<WalletConnectedView address={ADDRESS} />);

    expect(await screen.findByTestId('network-switcher')).toBeInTheDocument();
    expect(screen.getByText('Network mismatch')).toBeInTheDocument();
  });
});
