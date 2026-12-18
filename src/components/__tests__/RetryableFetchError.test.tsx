import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RetryableFetchError } from '@/components/RetryableFetchError';

describe('RetryableFetchError', () => {
  it('shows a retry action and invokes the data refetch callback', async () => {
    const onRetry = jest.fn().mockResolvedValue(undefined);

    render(<RetryableFetchError message="Search could not be loaded." onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Search could not be loaded.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(onRetry).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it('keeps retry available when a retry also fails', async () => {
    const onRetry = jest.fn().mockRejectedValue(new Error('still offline'));
    render(<RetryableFetchError onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(onRetry).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
