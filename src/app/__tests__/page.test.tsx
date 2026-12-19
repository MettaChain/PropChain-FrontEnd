import React from 'react';
import { render, screen, within } from '@testing-library/react';
import HomePage from '@/app/page';
import { errorMonitoring } from '@/utils/errorMonitoringService';
import {
  cleanupExtensionErrorHandling,
  setupExtensionErrorHandling,
} from '@/utils/extensionDetection';
import { ErrorCategory, ErrorSeverity } from '@/types/errors';

const translations: Record<string, string> = {
  'app.tagline': 'Multi-Chain Real Estate Platform',
  'app.subtitle':
    'Experience seamless wallet connectivity across Ethereum, Polygon, and Binance Smart Chain',
  'navigation.browseProperties': 'Browse Properties',
  'navigation.viewMobileProperties': 'View Mobile Properties',
  'wallet.connectYourWallet': 'Connect Your Wallet',
  'wallet.walletInformation': 'Wallet Information',
  'wallet.address': 'Address',
  'wallet.balance': 'Balance',
  'wallet.network': 'Network',
  'wallet.multiWalletSupport': 'Multi-Wallet Support',
  'wallet.networkSwitching': 'Network Switching',
  'wallet.persistentState': 'Persistent State',
  'transactions.sampleTransaction': 'Sample Transaction',
  'transactions.executeTransaction': 'Execute Transaction',
  'chains.chainSpecificFeatures': 'Chain-Specific Features',
  'chains.ethereum': 'Ethereum Mainnet',
  'chains.ethereumDescription': 'High security, extensive DeFi ecosystem',
  'chains.polygonDescription': 'Low fees, fast transactions',
  'chains.bscDescription': 'Low fees, high throughput',
  'chains.multiChainFeatures': 'Multi-Chain Features',
  'chains.seamlessChainSwitching': 'Seamless chain switching',
  'chains.connectionSurvivesRefreshes': 'Connection survives refreshes',
  'mobile.mobileFirstPropertyExperience': 'Mobile-First Property Experience',
  'mobile.touchOptimizedPropertyViewing':
    'Experience our touch-optimized property viewing with AR preview, location discovery, and offline support',
};

const mockWalletState = {
  isConnected: false,
  address: null as string | null,
  balance: null as string | null,
  walletType: null,
  chainId: 1 as const,
  isConnecting: false,
  isSwitchingNetwork: false,
  error: null,
  isLoading: false,
  lastUpdated: null,
  setConnected: jest.fn(),
  setDisconnected: jest.fn(),
  setChainId: jest.fn(),
  setConnecting: jest.fn(),
  setSwitchingNetwork: jest.fn(),
  setError: jest.fn(),
  setBalance: jest.fn(),
  clearError: jest.fn(),
  setLoading: jest.fn(),
  setLastUpdated: jest.fn(),
  reset: jest.fn(),
};

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => translations[key] ?? key,
  }),
}));

jest.mock('@/store/walletStore', () => ({
  useWalletStore: () => mockWalletState,
}));

jest.mock('@/utils/walletPersistence', () => ({
  useWalletPersistence: jest.fn(),
}));

jest.mock('@/utils/extensionDetection', () => ({
  setupExtensionErrorHandling: jest.fn(),
  cleanupExtensionErrorHandling: jest.fn(),
}));

jest.mock('@/utils/errorMonitoringService', () => ({
  errorMonitoring: {
    monitorError: jest.fn(),
  },
}));

jest.mock('@/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

jest.mock('@/utils/secureId', () => ({
  generateErrorId: jest.fn(() => 'generated-error-id'),
}));

jest.mock('@/components/WalletConnector', () => ({
  WalletConnector: () => <div data-testid="wallet-connector" />,
}));

jest.mock('@/components/LanguageSwitcher', () => ({
  LanguageSwitcher: () => <div data-testid="language-switcher" />,
}));

jest.mock('@/components/ChainMismatchBanner', () => ({
  ChainMismatchBanner: ({ className }: { className?: string }) => (
    <div data-testid="chain-mismatch-banner" className={className} />
  ),
}));

jest.mock('@/components/RecentlyViewed', () => ({
  RecentlyViewed: () => <section data-testid="recently-viewed" />,
}));

jest.mock('@/components/LoadingSpinner', () => ({
  LoadingState: () => null,
  LoadingSpinner: () => null,
}));

jest.mock('@/components/error/EnhancedErrorBoundary', () => ({
  ErrorBoundaryPresets: {
    ui: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  },
}));

describe('HomePage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWalletState.isConnected = false;
    mockWalletState.address = null;
    mockWalletState.balance = null;
  });

  it('renders the hero section, page chrome, and primary CTA', () => {
    render(<HomePage />);

    expect(
      screen.getByRole('heading', {
        name: 'Multi-Chain Real Estate Platform',
      })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(translations['app.subtitle']).length
    ).toBeGreaterThan(0);

    const browseLink = screen.getByRole('link', {
      name: 'Browse Properties',
    });
    expect(browseLink).toHaveAttribute('href', '/properties');

    expect(screen.getByTestId('language-switcher')).toBeInTheDocument();
    expect(screen.getByTestId('wallet-connector')).toBeInTheDocument();
    expect(screen.getByTestId('chain-mismatch-banner')).toBeInTheDocument();
    expect(screen.getByTestId('recently-viewed')).toBeInTheDocument();
  });

  it('shows the empty wallet state with wallet CTAs when disconnected', () => {
    render(<HomePage />);

    const heading = screen.getByRole('heading', {
      name: 'Connect Your Wallet',
    });
    const section = heading.closest('section');
    expect(section).not.toBeNull();

    const queries = within(section as HTMLElement);

    const metamaskLink = queries.getByRole('link', {
      name: 'Install MetaMask',
    });
    expect(metamaskLink).toHaveAttribute(
      'href',
      'https://metamask.io/download/'
    );
    expect(metamaskLink).toHaveAttribute('target', '_blank');
    expect(metamaskLink).toHaveAttribute('rel', 'noopener noreferrer');

    const coinbaseLink = queries.getByRole('link', {
      name: 'Get Coinbase Wallet',
    });
    expect(coinbaseLink).toHaveAttribute(
      'href',
      'https://www.coinbase.com/wallet'
    );
    expect(coinbaseLink).toHaveAttribute('target', '_blank');

    const walletConnectLinks = queries.getAllByRole('link', {
      name: 'WalletConnect',
    });
    expect(
      walletConnectLinks.some(
        (link) => link.getAttribute('href') === 'https://walletconnect.com/'
      )
    ).toBe(true);

    expect(screen.getByText('What is a wallet?')).toBeInTheDocument();
  });

  it('renders the connected listing sections and mobile CTA', () => {
    mockWalletState.isConnected = true;
    mockWalletState.address =
      '0x1234567890abcdef1234567890abcdef12345678';
    mockWalletState.balance = '2.5';

    render(<HomePage />);

    expect(
      screen.queryByRole('heading', { name: 'Connect Your Wallet' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Wallet Information' })
    ).toBeInTheDocument();
    expect(screen.getByText('0x123456...345678')).toBeInTheDocument();
    expect(screen.getByText('2.5 ETH')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Chain-Specific Features' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Multi-Chain Features' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Sample Transaction' })
    ).toBeInTheDocument();

    const mobileLink = screen.getByRole('link', {
      name: /view mobile properties/i,
    });
    expect(mobileLink).toHaveAttribute('href', '/mobile-properties');
  });

  it('renders safely when connected but wallet data is still empty', () => {
    mockWalletState.isConnected = true;

    render(<HomePage />);

    expect(
      screen.getByRole('heading', { name: 'Wallet Information' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Connect Your Wallet' })
    ).not.toBeInTheDocument();
  });

  it('renders the platform feature links with the expected destinations', () => {
    render(<HomePage />);

    const nav = screen.getByRole('navigation', {
      name: 'Platform features',
    });
    const queries = within(nav);

    const expectedLinks: Array<[string, string]> = [
      ['Browse Properties', '/properties'],
      ['Transaction History', '/transactions'],
      ['Governance', '/governance'],
      ['Tax Reports', '/tax-report'],
      ['Accessibility', '/accessibility'],
    ];

    for (const [label, href] of expectedLinks) {
      expect(
        queries.getByRole('link', { name: new RegExp(label) })
      ).toHaveAttribute('href', href);
    }
  });

  it('monitors global errors and cleans up listeners on unmount', () => {
    const { unmount } = render(<HomePage />);
    const monitorError = errorMonitoring.monitorError as jest.Mock;

    expect(setupExtensionErrorHandling).toHaveBeenCalled();

    window.dispatchEvent(
      new ErrorEvent('error', {
        message: 'Unexpected failure',
        filename: 'app.ts',
        lineno: 3,
        colno: 4,
      })
    );

    expect(monitorError).toHaveBeenCalledWith(
      expect.objectContaining({
        category: ErrorCategory.UI,
        severity: ErrorSeverity.HIGH,
        message: 'Unexpected failure',
        context: expect.objectContaining({
          filename: 'app.ts',
          lineno: 3,
          colno: 4,
        }),
      })
    );

    const rejectionEvent = Object.assign(new Event('unhandledrejection'), {
      reason: new Error('Network blip'),
    });
    window.dispatchEvent(rejectionEvent);

    expect(monitorError).toHaveBeenCalledWith(
      expect.objectContaining({
        category: ErrorCategory.NETWORK,
        severity: ErrorSeverity.MEDIUM,
        message: 'Network blip',
      })
    );

    monitorError.mockClear();
    unmount();

    expect(cleanupExtensionErrorHandling).toHaveBeenCalled();

    window.dispatchEvent(
      new ErrorEvent('error', { message: 'After unmount' })
    );
    expect(monitorError).not.toHaveBeenCalled();
  });
});
