'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';

export interface RetryableFetchErrorProps {
  message?: string;
  onRetry: () => void | Promise<unknown>;
  title?: string;
}

export function RetryableFetchError({
  message = 'Check your connection and try again.',
  onRetry,
  title = "We couldn't load this data",
}: RetryableFetchErrorProps) {
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    if (isRetrying) return;
    setIsRetrying(true);
    try {
      await onRetry();
    } catch {
      // Keep the error panel available so the user can retry again.
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <section role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 px-6 py-12 text-center dark:border-red-900 dark:bg-red-950/30">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
      <p className="max-w-lg text-sm text-gray-600 dark:text-gray-300">{message}</p>
      <button
        type="button"
        onClick={handleRetry}
        disabled={isRetrying}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-wait disabled:opacity-70"
      >
        <RefreshCw className={`h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
        {isRetrying ? 'Retrying...' : 'Try again'}
      </button>
    </section>
  );
}
