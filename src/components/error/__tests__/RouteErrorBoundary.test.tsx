const pushMock = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: jest.fn(),
    refresh: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    prefetch: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

import React from 'react';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { RouteErrorBoundary } from '@/components/error/RouteErrorBoundary';
import { ErrorCategory, ErrorSeverity, type AppError } from '@/types/errors';

describe('RouteErrorBoundary', () => {
  const resetError = jest.fn();
  const baseError: AppError = {
    id: 'error-123',
    category: ErrorCategory.NETWORK,
    severity: ErrorSeverity.HIGH,
    message: 'Unable to reach the network',
    userMessage: 'Cannot reach network at this time.',
    timestamp: new Date(),
    context: { endpoint: '/properties' },
    isRecoverable: false,
    shouldReport: true,
  };

  beforeEach(() => {
    pushMock.mockClear();
    resetError.mockClear();
  });

  it('renders the expected error UI for a network error', () => {
    render(<RouteErrorBoundary error={baseError} routeName="Properties" resetError={resetError} />);

    expect(screen.getByRole('heading', { name: /Network Error/i })).toBeInTheDocument();
    expect(screen.getByText(/Cannot reach network at this time./i)).toBeInTheDocument();
    expect(screen.getByText(/Error in:/i)).toBeInTheDocument();
    expect(screen.getByText('Properties')).toBeInTheDocument();
    expect(screen.getByText(/Error Details/i)).toBeInTheDocument();
  });

  it('renders wallet-specific title for web3 errors', () => {
    const web3Error: AppError = {
      ...baseError,
      category: ErrorCategory.WEB3,
      userMessage: 'Wallet connection was interrupted.',
    };

    render(<RouteErrorBoundary error={web3Error} routeName="Dashboard" resetError={resetError} />);

    expect(screen.getByRole('heading', { name: /Wallet Connection Error/i })).toBeInTheDocument();
    expect(screen.getByText(/Wallet connection was interrupted\./i)).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('falls back to a generic title for unknown error categories', () => {
    const unknownError: AppError = {
      ...baseError,
      category: ErrorCategory.UNKNOWN,
      userMessage: 'Something unexpected happened.',
    };

    render(<RouteErrorBoundary error={unknownError} routeName="Home" resetError={resetError} />);

    expect(screen.getByRole('heading', { name: /Something went wrong/i })).toBeInTheDocument();
  });

  it('calls resetError when the retry button is clicked', async () => {
    const user = userEvent.setup();
    render(<RouteErrorBoundary error={baseError} routeName="Properties" resetError={resetError} />);

    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(resetError).toHaveBeenCalledTimes(1);
  });

  it('navigates home and resets the error when the home button is clicked', async () => {
    const user = userEvent.setup();
    render(<RouteErrorBoundary error={baseError} routeName="Properties" resetError={resetError} />);

    await user.click(screen.getByRole('button', { name: /go home/i }));

    expect(pushMock).toHaveBeenCalledWith('/');
    expect(resetError).toHaveBeenCalledTimes(1);
  });

  it('renders a browse properties link for recovery navigation', () => {
    render(<RouteErrorBoundary error={baseError} routeName="Properties" resetError={resetError} />);

    const link = screen.getByRole('link', { name: /browse all properties/i });
    expect(link).toHaveAttribute('href', '/properties');
  });

  it('shows technical details when context is available', () => {
    render(<RouteErrorBoundary error={baseError} routeName="Properties" resetError={resetError} />);

    expect(screen.getByText(/"endpoint": "\/properties"/)).toBeInTheDocument();
  });
});
