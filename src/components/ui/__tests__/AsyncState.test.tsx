import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AsyncState, resolveAsyncStatus } from '../AsyncState';

describe('AsyncState shared UI (#1613)', () => {
  afterEach(() => cleanup());

  it('renders loading message', () => {
    render(<AsyncState status="loading" loadingMessage="Fetching properties…" />);
    expect(screen.getByRole('status')).toHaveTextContent(/fetching properties/i);
  });

  it('renders empty title and description', () => {
    render(
      <AsyncState
        status="empty"
        emptyTitle="No listings"
        emptyDescription="Try adjusting filters"
      />
    );
    expect(screen.getByText('No listings')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting filters')).toBeInTheDocument();
  });

  it('renders error with retry action', () => {
    const onRetry = jest.fn();
    render(
      <AsyncState status="error" errorMessage="Network down" onRetry={onRetry} />
    );
    expect(screen.getByText('Network down')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders children on success', () => {
    render(
      <AsyncState status="success">
        <p>Property grid</p>
      </AsyncState>
    );
    expect(screen.getByText('Property grid')).toBeInTheDocument();
  });

  it('resolveAsyncStatus maps flags correctly', () => {
    expect(resolveAsyncStatus({ isLoading: true })).toBe('loading');
    expect(resolveAsyncStatus({ isError: true })).toBe('error');
    expect(resolveAsyncStatus({ isEmpty: true })).toBe('empty');
    expect(resolveAsyncStatus({ hasData: true })).toBe('success');
    expect(resolveAsyncStatus({})).toBe('idle');
  });
});
