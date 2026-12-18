'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChainId } from '@/config/chains';
import { useWalletStore } from '@/store/walletStore';
import {
  getChainRecovery,
  getChainStatus,
  parseChainId,
  requestChainSwitch,
  type ChainRecovery,
  type ChainStatus,
} from './chainMismatch';

export interface UseWalletChainStatusOptions {
  /** The chain the current screen needs. Omit when any supported chain is fine. */
  expectedChainId?: ChainId | null;
  /** Override the EIP-1193 provider (tests, embedded wallets). Defaults to `window.ethereum`. */
  provider?: EthereumProvider | null;
}

export interface WalletChainStatus {
  /** Chain the wallet itself reports, or `null` if unknown. */
  walletChainId: number | null;
  status: ChainStatus;
  /** What went wrong and how to fix it, or `null` when nothing needs fixing. */
  recovery: ChainRecovery | null;
  /** Whether the wallet can be asked to switch networks from the page. */
  canSwitch: boolean;
  isSwitching: boolean;
  /** User-facing reason the last switch failed. */
  switchError: string | null;
  /** Ask the wallet to switch to `chainId` (default: the recovery target). */
  switchToTarget: (chainId?: ChainId) => Promise<boolean>;
}

const UNKNOWN: ChainStatus = { kind: 'unknown' };

/**
 * Tracks the chain the wallet is *actually* on (issue #1618).
 *
 * The wallet store only ever holds supported chain ids, and the session is
 * dropped when the wallet moves to an unsupported chain, so the store alone
 * can't explain to the user what happened. This hook reads `eth_chainId`
 * straight from the provider, follows `chainChanged`, and only reports a
 * problem while a wallet is linked to the site (session connected or
 * accounts authorised), so visitors without a wallet never see a warning.
 */
export function useWalletChainStatus(options: UseWalletChainStatusOptions = {}): WalletChainStatus {
  const { isConnected, chainId: sessionChainId, setChainId } = useWalletStore();

  const provider =
    options.provider !== undefined
      ? options.provider
      : typeof window !== 'undefined'
        ? window.ethereum ?? null
        : null;

  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [hasAccounts, setHasAccounts] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!provider) {
      setWalletChainId(null);
      setHasAccounts(false);
      return undefined;
    }

    let active = true;

    const readInitialState = async () => {
      try {
        const [accounts, chain] = await Promise.all([
          provider.request<unknown>({ method: 'eth_accounts' }),
          provider.request<unknown>({ method: 'eth_chainId' }),
        ]);
        if (!active) return;
        setHasAccounts(Array.isArray(accounts) && accounts.length > 0);
        setWalletChainId(parseChainId(chain));
      } catch {
        // Locked or unavailable wallet: nothing to report.
        if (!active) return;
        setHasAccounts(false);
        setWalletChainId(null);
      }
    };
    void readInitialState();

    const handleChainChanged = (chain: unknown) => {
      setWalletChainId(parseChainId(chain));
      setSwitchError(null);
    };
    const handleAccountsChanged = (accounts: unknown) => {
      setHasAccounts(Array.isArray(accounts) && accounts.length > 0);
    };
    const handleDisconnect = () => {
      setHasAccounts(false);
      setWalletChainId(null);
    };

    provider.on?.('chainChanged', handleChainChanged);
    provider.on?.('accountsChanged', handleAccountsChanged);
    provider.on?.('disconnect', handleDisconnect);

    return () => {
      active = false;
      provider.removeListener?.('chainChanged', handleChainChanged);
      provider.removeListener?.('accountsChanged', handleAccountsChanged);
      provider.removeListener?.('disconnect', handleDisconnect);
    };
    // Re-read when the session connects: the wallet may have authorised
    // accounts or changed chain during the connect flow.
  }, [provider, isConnected]);

  const isWalletLinked = isConnected || hasAccounts;
  const expectedChainId = options.expectedChainId ?? null;

  const status = useMemo<ChainStatus>(
    () => (isWalletLinked ? getChainStatus(walletChainId, expectedChainId) : UNKNOWN),
    [isWalletLinked, walletChainId, expectedChainId],
  );

  const canSwitch = Boolean(provider);

  const recovery = useMemo(
    () =>
      getChainRecovery(status, {
        canSwitchProgrammatically: canSwitch,
        isSessionConnected: isConnected,
        // Send users back to the chain their session was last on.
        preferredChainId: isConnected ? sessionChainId : undefined,
      }),
    [status, canSwitch, isConnected, sessionChainId],
  );

  const targetChainId = recovery?.targetChainId;

  const switchToTarget = useCallback(
    async (chainId?: ChainId): Promise<boolean> => {
      const target = chainId ?? targetChainId;
      if (!target) return false;

      setIsSwitching(true);
      setSwitchError(null);
      const result = await requestChainSwitch(provider, target);
      if (!mountedRef.current) return result.ok;

      setIsSwitching(false);
      if (result.ok) {
        setWalletChainId(result.chainId);
        if (isConnected) setChainId(result.chainId);
        return true;
      }
      setSwitchError(result.message);
      return false;
    },
    [provider, targetChainId, isConnected, setChainId],
  );

  return { walletChainId, status, recovery, canSwitch, isSwitching, switchError, switchToTarget };
}
