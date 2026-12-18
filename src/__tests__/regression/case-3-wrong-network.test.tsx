import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// TODO: real import path of the component that shows wallet/property state
import PropertyList from '@/components/PropertyList';

// TODO: real path and name of the wallet hook/context the component uses
const mockUseWallet = vi.fn();
vi.mock('@/hooks/useWallet', () => ({
  useWallet: () => mockUseWallet(),
}));

describe('Regression case 3: wrong network state', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Deterministic state: wallet connected, but on the wrong chain
    mockUseWallet.mockReturnValue({
      isConnected: true,
      address: '0x0000000000000000000000000000000000000001',
      chainId: 999, // TODO: any id that is not the supported chain
      switchNetwork: vi.fn(),
    });
  });

  it('shows the wrong-network message instead of property data', () => {
    render(<PropertyList />);

    // TODO: match the exact user-visible text in your component
    expect(screen.getByText(/wrong network|switch network/i)).toBeInTheDocument();
    expect(screen.queryByTestId('property-card')).not.toBeInTheDocument();
  });

  it('offers a way to switch network', () => {
    render(<PropertyList />);
    expect(
      screen.getByRole('button', { name: /switch network/i })
    ).toBeInTheDocument();
  });
});
