import React from 'react';
import { render, screen } from '@testing-library/react';
import { ClientProviders } from '@/components/ClientProviders';

const startOnboarding = jest.fn();
const mockUseOnboardingStore = jest.fn();

jest.mock('@/store/onboardingStore', () => ({
  useOnboardingStore: () => mockUseOnboardingStore(),
}));

jest.mock('@/config/wagmi', () => ({
  config: {},
}));

jest.mock('wagmi', () => ({
  WagmiProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="wagmi-provider">{children}</div>
  ),
}));

jest.mock('@/providers/QueryProvider', () => ({
  QueryProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="query-provider">{children}</div>
  ),
}));

jest.mock('@/providers/ChainAwareProvider', () => ({
  ChainAwareProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="chain-aware-provider">{children}</div>
  ),
}));

jest.mock('@/components/PerformanceMonitor', () => ({
  PerformanceMonitor: () => <div data-testid="performance-monitor" />,
}));

jest.mock('@/components/ServiceWorkerRegistration', () => ({
  ServiceWorkerRegistration: () => <div data-testid="service-worker-registration" />,
}));

jest.mock('@/components/OfflineIndicator', () => ({
  OfflineIndicator: () => <div data-testid="offline-indicator" />,
}));

jest.mock('@/components/LoadingProgressBar', () => ({
  LoadingProgressBar: () => <div data-testid="loading-progress-bar" />,
}));

jest.mock('@/components/DomainWarningBanner', () => ({
  DomainWarningBanner: () => <div data-testid="domain-warning-banner" />,
}));

jest.mock('@/components/ThemeProvider', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="theme-provider">{children}</div>
  ),
}));

jest.mock('@/components/GlobalThemeToggle', () => ({
  GlobalThemeToggle: () => <div data-testid="global-theme-toggle" />,
}));

jest.mock('@/components/HydrationProvider', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="hydration-provider">{children}</div>
  ),
}));

jest.mock('next/dynamic', () => () => {
  const MockDynamic = () => <div data-testid="dynamic-component" />;
  MockDynamic.displayName = 'MockDynamic';
  return MockDynamic;
});

jest.mock('@/lib/i18n', () => ({}));

describe('ClientProviders', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockUseOnboardingStore.mockReturnValue({
      startOnboarding,
      hasCompletedOnboarding: true,
    });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders children inside the provider composition', () => {
    render(
      <ClientProviders>
        <div data-testid="app-content">Hello</div>
      </ClientProviders>
    );

    expect(screen.getByTestId('app-content')).toBeInTheDocument();
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });

  it('mounts core providers and global UI components', () => {
    render(
      <ClientProviders>
        <div>Content</div>
      </ClientProviders>
    );

    expect(screen.getByTestId('theme-provider')).toBeInTheDocument();
    expect(screen.getByTestId('wagmi-provider')).toBeInTheDocument();
    expect(screen.getByTestId('query-provider')).toBeInTheDocument();
    expect(screen.getByTestId('chain-aware-provider')).toBeInTheDocument();
    expect(screen.getByTestId('performance-monitor')).toBeInTheDocument();
    expect(screen.getByTestId('service-worker-registration')).toBeInTheDocument();
    expect(screen.getByTestId('offline-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('loading-progress-bar')).toBeInTheDocument();
    expect(screen.getByTestId('domain-warning-banner')).toBeInTheDocument();
    expect(screen.getByTestId('global-theme-toggle')).toBeInTheDocument();
  });

  it('exposes the app status announcer for screen readers', () => {
    render(
      <ClientProviders>
        <div>Content</div>
      </ClientProviders>
    );

    const announcer = document.getElementById('app-status-announcer');
    expect(announcer).toBeInTheDocument();
    expect(announcer).toHaveAttribute('aria-live', 'polite');
    expect(announcer).toHaveAttribute('aria-atomic', 'false');
  });

  it('does not start onboarding when it was already completed', () => {
    render(
      <ClientProviders>
        <div>Content</div>
      </ClientProviders>
    );

    jest.advanceTimersByTime(2000);

    expect(startOnboarding).not.toHaveBeenCalled();
  });

  it('starts onboarding for new users after the startup delay', () => {
    mockUseOnboardingStore.mockReturnValue({
      startOnboarding,
      hasCompletedOnboarding: false,
    });

    render(
      <ClientProviders>
        <div>Content</div>
      </ClientProviders>
    );

    expect(startOnboarding).not.toHaveBeenCalled();
    jest.advanceTimersByTime(2000);
    expect(startOnboarding).toHaveBeenCalledTimes(1);
  });
});
