'use client';

import React, { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { ChainId } from '@/config/chains';
import { useWalletChainStatus } from '@/lib/web3/useWalletChainStatus';
import { cn } from '@/lib/utils';

export interface ChainMismatchBannerProps {
  /** The chain this screen needs. Omit when any supported chain is fine. */
  expectedChainId?: ChainId | null;
  /** Override the EIP-1193 provider (tests). Defaults to `window.ethereum`. */
  provider?: EthereumProvider | null;
  className?: string;
}

/**
 * Explains an unsupported or wrong network and walks the user through fixing
 * it (issue #1618). Renders nothing while the wallet is on a usable chain.
 */
export function ChainMismatchBanner({ expectedChainId, provider, className }: ChainMismatchBannerProps) {
  const { recovery, canSwitch, isSwitching, switchError, switchToTarget } = useWalletChainStatus({
    expectedChainId,
    provider,
  });
  const headingId = useId();
  const stepsId = useId();

  if (!recovery) return null;

  return (
    <section
      aria-labelledby={headingId}
      data-testid="chain-mismatch-banner"
      className={cn(
        'mx-auto my-4 max-w-7xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900',
        'dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          {/* Announced once when the problem appears. */}
          <div role="alert">
            <h2 id={headingId} className="font-semibold">
              {recovery.title}
            </h2>
            <p className="mt-1 text-sm">{recovery.description}</p>
          </div>

          <p id={stepsId} className="mt-3 text-sm font-medium">
            How to fix it:
          </p>
          <ol aria-labelledby={stepsId} className="mt-1 list-decimal space-y-1 pl-5 text-sm">
            {recovery.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          {canSwitch && (
            <button
              type="button"
              onClick={() => void switchToTarget()}
              disabled={isSwitching}
              aria-busy={isSwitching || undefined}
              className="mt-3 inline-flex items-center rounded-lg bg-amber-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {isSwitching
                ? `Waiting for your wallet to switch to ${recovery.targetChainName}…`
                : `Switch to ${recovery.targetChainName}`}
            </button>
          )}

          {/* Always mounted so screen readers pick up later updates. */}
          <p role="status" aria-live="polite" className="mt-2 text-sm font-medium empty:hidden">
            {switchError ?? ''}
          </p>
        </div>
      </div>
    </section>
  );
}

export default ChainMismatchBanner;
