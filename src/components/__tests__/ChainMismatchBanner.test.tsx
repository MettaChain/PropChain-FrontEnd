import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ChainMismatchBanner } from '@/components/ChainMismatchBanner';
import { useWalletStore } from '@/store/walletStore';

// Breaks the chains -> env -> logger -> csrfClient -> walletStore -> chains
// import cycle, as other suites do.
jest.mock('@/utils/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

type Listener = (...args: unknown[]) => void;

function createProvider(initial: { chainId: string; accounts?: string[] }) {
  const listeners: Record<string, Listener[]> = {};
  const provider = {
    request: jest.fn(async ({ method }: { method: string }) => {
      if (method === 'eth_chainId') return initial.chainId;
      if (method === 'eth_accounts') return initial.accounts ?? ['0x742D35cC6634C0532925a3B8d4c9dB96c4b4dB45'];
      return null;
    }),
    on: jest.fn((event: string, listener: Listener) => {
      (listeners[event] ??= []).push(listener);
    }),
    removeListener: jest.fn((event: string, listener: Listener) => {
      listeners[event] = (listeners[event] ?? []).filter((l) => l !== listener);
    }),
    emit(event: string, ...args: unknown[]) {
      (listeners[event] ?? []).forEach((l) => l(...args));
    },
  };
  return provider as typeof provider & EthereumProvider;
}

describe('ChainMismatchBanner', () => {
  beforeEach(() => {
    act(() => {
      useWalletStore.getState().reset();
    });
  });

  it('renders nothing on a supported chain', async () => {
    const provider = createProvider({ chainId: '0x1' });
    render(<ChainMismatchBanner provider={provider} />);
    await waitFor(() => expect(provider.request).toHaveBeenCalledWith({ method: 'eth_chainId' }));
    expect(screen.queryByTestId('chain-mismatch-banner')).not.toBeInTheDocument();
  });

  it('renders nothing for visitors without a linked wallet', async () => {
    const provider = createProvider({ chainId: '0xaa36a7', accounts: [] });
    render(<ChainMismatchBanner provider={provider} />);
    await waitFor(() => expect(provider.request).toHaveBeenCalledWith({ method: 'eth_accounts' }));
    expect(screen.queryByTestId('chain-mismatch-banner')).not.toBeInTheDocument();
  });

  it('explains an unsupported network with numbered recovery steps', async () => {
    const provider = createProvider({ chainId: '0xaa36a7' });
    render(<ChainMismatchBanner provider={provider} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Unsupported network');
    expect(alert).toHaveTextContent('Sepolia testnet');

    const steps = screen.getByRole('list', { name: 'How to fix it:' });
    expect(steps.tagName).toBe('OL');
    expect(steps.querySelectorAll('li').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole('button', { name: 'Switch to Ethereum' })).toBeEnabled();
  });

  it('switches the network and disappears on success', async () => {
    const provider = createProvider({ chainId: '0x5' });
    render(<ChainMismatchBanner provider={provider} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Switch to Ethereum' }));

    await waitFor(() =>
      expect(provider.request).toHaveBeenCalledWith({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0x1' }],
      }),
    );
    await waitFor(() => expect(screen.queryByTestId('chain-mismatch-banner')).not.toBeInTheDocument());
  });

  it('announces why a switch failed', async () => {
    const provider = createProvider({ chainId: '0x5' });
    provider.request.mockImplementation(async ({ method }: { method: string }) => {
      if (method === 'eth_chainId') return '0x5';
      if (method === 'eth_accounts') return ['0xabc'];
      throw { code: 4001, message: 'User rejected the request.' };
    });
    render(<ChainMismatchBanner provider={provider} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Switch to Ethereum' }));

    // The live region is always mounted; wait for its text to change.
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('cancelled in your wallet'));
    expect(screen.getByRole('button', { name: 'Switch to Ethereum' })).toBeEnabled();
  });

  it('reacts to chainChanged events from the wallet', async () => {
    const provider = createProvider({ chainId: '0x1' });
    render(<ChainMismatchBanner provider={provider} />);
    await waitFor(() => expect(provider.on).toHaveBeenCalledWith('chainChanged', expect.any(Function)));

    act(() => provider.emit('chainChanged', '0x2105'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Base');

    act(() => provider.emit('chainChanged', '0x89'));
    await waitFor(() => expect(screen.queryByTestId('chain-mismatch-banner')).not.toBeInTheDocument());
  });

  it('flags a supported but wrong chain when the page needs a specific one', async () => {
    const provider = createProvider({ chainId: '0x38' });
    render(<ChainMismatchBanner provider={provider} expectedChainId={137} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This page needs Polygon, but your wallet is connected to Binance Smart Chain.',
    );
    expect(screen.getByRole('button', { name: 'Switch to Polygon' })).toBeInTheDocument();
  });

  it('renders nothing without a provider, since there is no chain to judge', () => {
    act(() => {
      useWalletStore.getState().setConnected('0xabc', 'walletconnect', 1);
    });
    render(<ChainMismatchBanner provider={null} />);
    // No provider means no chain information, so nothing to flag.
    expect(screen.queryByTestId('chain-mismatch-banner')).not.toBeInTheDocument();
  });
});
