import React from 'react';
import { render, screen, act } from '@testing-library/react';

// Mock RouteErrorBoundary
jest.mock('@/components/error/RouteErrorBoundary', () => ({
  RouteErrorBoundary: ({
    error,
    routeName,
    resetError,
  }: {
    error: unknown;
    routeName: string;
    resetError: () => void;
  }) => (
    <div data-testid="route-error-boundary">
      <span data-testid="route-name">{routeName}</span>
      <button data-testid="reset-button" onClick={resetError}>
        Reset
      </button>
    </div>
  ),
}));

// Mock ErrorFactory
const mockFromError = jest.fn().mockReturnValue({ id: 'mocked-error', message: 'mocked' });
jest.mock('@/utils/errorFactory', () => ({
  ErrorFactory: {
    fromError: (...args: unknown[]) => mockFromError(...args),
  },
}));

// Mock logger
const mockLoggerError = jest.fn();
jest.mock('@/utils/logger', () => ({
  logger: {
    error: (...args: unknown[]) => mockLoggerError(...args),
  },
}));

// Mock fetch
const mockFetch = jest.fn().mockResolvedValue({ ok: true });
global.fetch = mockFetch as unknown as typeof fetch;

// Import after mocks
import ErrorPage from '../error';
import { ErrorCategory } from '@/types/errors';

describe('Error page (app error boundary)', () => {
  const mockReset = jest.fn();
  const baseError = new Error('Something went wrong');

  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue({ ok: true });
  });

  it('renders without crashing when given an error and reset function', () => {
    render(<ErrorPage error={baseError} reset={mockReset} />);
    expect(screen.getByTestId('route-error-boundary')).toBeInTheDocument();
  });

  it('renders the RouteErrorBoundary with routeName "Global"', () => {
    render(<ErrorPage error={baseError} reset={mockReset} />);
    expect(screen.getByTestId('route-name')).toHaveTextContent('Global');
  });

  it('calls reset when the reset button is clicked', async () => {
    render(<ErrorPage error={baseError} reset={mockReset} />);
    const resetButton = screen.getByTestId('reset-button');
    await act(async () => {
      resetButton.click();
    });
    expect(mockReset).toHaveBeenCalledTimes(1);
  });

  it('calls ErrorFactory.fromError with the error and UI category in useEffect', async () => {
    await act(async () => {
      render(<ErrorPage error={baseError} reset={mockReset} />);
    });
    expect(mockFromError).toHaveBeenCalledWith(
      baseError,
      ErrorCategory.UI,
      expect.objectContaining({
        context: expect.objectContaining({ route: 'global' }),
      }),
    );
  });

  it('calls logger.error in useEffect', async () => {
    await act(async () => {
      render(<ErrorPage error={baseError} reset={mockReset} />);
    });
    expect(mockLoggerError).toHaveBeenCalledWith(
      'Global error boundary caught error:',
      expect.anything(),
    );
  });

  it('POSTs to /api/errors with error details in useEffect', async () => {
    await act(async () => {
      render(<ErrorPage error={baseError} reset={mockReset} />);
    });
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/errors',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        body: expect.stringContaining(baseError.message),
      }),
    );
  });

  it('handles errors that have a digest field', async () => {
    const errorWithDigest = Object.assign(new Error('Digest error'), { digest: 'abc123' });
    await act(async () => {
      render(<ErrorPage error={errorWithDigest} reset={mockReset} />);
    });
    expect(mockFromError).toHaveBeenCalledWith(
      errorWithDigest,
      ErrorCategory.UI,
      expect.objectContaining({
        context: expect.objectContaining({ digest: 'abc123' }),
      }),
    );
    const fetchBody = JSON.parse(mockFetch.mock.calls[0][1].body as string);
    expect(fetchBody.context.digest).toBe('abc123');
  });

  it('handles fetch failures gracefully (logs error but does not throw)', async () => {
    const fetchError = new Error('Network failure');
    mockFetch.mockRejectedValueOnce(fetchError);
    await act(async () => {
      render(<ErrorPage error={baseError} reset={mockReset} />);
    });
    // logger.error is called twice: once for the main error, once for the fetch failure
    expect(mockLoggerError).toHaveBeenCalledTimes(2);
    expect(mockLoggerError).toHaveBeenLastCalledWith('Failed to report error:', fetchError);
  });
});
