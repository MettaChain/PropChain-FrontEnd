"use client";

import React from "react";
import { ArrowRight, FileSignature } from "lucide-react";
import { formatEthFromWei, shortenAddress } from "@/utils/formatting";

export interface TransactionIntentInput {
  to: string;
  value?: string;
  data?: string;
  chainId?: number;
  /** Human verb for the action, e.g. "Send", "Confirm", "Sign". */
  action?: string;
}

/**
 * Builds a plain-language description of what a wallet prompt will authorize.
 */
export function describeTransactionIntent({
  to,
  value,
  data,
  chainId,
  action = "Confirm",
}: TransactionIntentInput): string {
  const recipient = shortenAddress(to, { fallback: "unknown recipient" });
  const amount = formatEthFromWei(value || "0", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
    useGrouping: false,
    fallback: "0",
  });
  const isContractInteraction = Boolean(data && data !== "0x");
  const network = chainId ? ` on chain ${chainId}` : "";

  if (isContractInteraction) {
    return `${action} contract interaction with ${recipient}${network}`;
  }

  return `${action} transfer of ${amount} ETH to ${recipient}${network}`;
}

interface TransactionIntentSummaryProps extends TransactionIntentInput {
  className?: string;
}

/**
 * Always-visible summary shown before a user signs or confirms a transaction.
 * It keeps the recipient, amount and action visible without opening raw details.
 */
export const TransactionIntentSummary: React.FC<TransactionIntentSummaryProps> = ({
  to,
  value,
  data,
  chainId,
  action = "Confirm",
  className = "",
}) => {
  const isContractInteraction = Boolean(data && data !== "0x");
  const amount = formatEthFromWei(value || "0", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
    useGrouping: false,
    fallback: "0",
  });

  return (
    <section
      aria-label="Transaction intent"
      data-testid="transaction-intent"
      className={`rounded-lg border border-blue-200 bg-blue-50 p-4 text-blue-950 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-100 ${className}`}
    >
      <div className="flex items-start gap-3">
        {isContractInteraction ? (
          <FileSignature className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        ) : (
          <ArrowRight className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="font-semibold">Transaction intent</h3>
          <p className="text-sm">
            {describeTransactionIntent({ to, value, data, chainId, action })}
          </p>
          <dl className="grid gap-1 text-xs sm:grid-cols-3">
            <div>
              <dt className="opacity-70">Action</dt>
              <dd className="font-medium">
                {isContractInteraction ? "Contract interaction" : action}
              </dd>
            </div>
            <div>
              <dt className="opacity-70">Recipient</dt>
              <dd className="font-mono break-all">{shortenAddress(to)}</dd>
            </div>
            <div>
              <dt className="opacity-70">Amount</dt>
              <dd className="font-medium">{amount} ETH</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
};

export default TransactionIntentSummary;
