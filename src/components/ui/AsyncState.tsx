'use client';

/**
 * Shared loading / empty / error presentation (#1613).
 * Pages should prefer this over ad-hoc spinners and empty copy.
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { LoadingState } from '@/components/LoadingSpinner';
import {
  EmptyState,
  ErrorEmptyState,
} from '@/components/ui/EmptyState';

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export interface AsyncStateProps {
  status: AsyncStatus;
  /** Shown while status === 'loading' */
  loadingMessage?: string;
  /** Empty-state title when status === 'empty' */
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: { label: string; onClick: () => void };
  /** Error message when status === 'error' */
  errorMessage?: string;
  onRetry?: () => void;
  /** Rendered when status is success (or idle with children) */
  children?: React.ReactNode;
  className?: string;
}

/**
 * Consistent loading / empty / error UI for list and detail pages.
 */
export function AsyncState({
  status,
  loadingMessage = 'Loading…',
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  errorMessage = 'Something went wrong',
  onRetry,
  children,
  className,
}: AsyncStateProps) {
  if (status === 'loading') {
    return (
      <div className={cn('py-12', className)}>
        <LoadingState message={loadingMessage} />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <ErrorEmptyState
        message={errorMessage}
        onRetry={onRetry}
        className={className}
      />
    );
  }

  if (status === 'empty') {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        variant="default"
        className={className}
      />
    );
  }

  return <>{children}</>;
}

/**
 * Derive a status from common query flags.
 */
export function resolveAsyncStatus(options: {
  isLoading?: boolean;
  isError?: boolean;
  isEmpty?: boolean;
  hasData?: boolean;
}): AsyncStatus {
  if (options.isLoading) return 'loading';
  if (options.isError) return 'error';
  if (options.isEmpty || options.hasData === false) return 'empty';
  if (options.hasData) return 'success';
  return 'idle';
}
