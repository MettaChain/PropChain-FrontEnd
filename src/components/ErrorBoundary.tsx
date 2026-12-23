
"use client";

import { Component } from "react";
import type { ReactNode, ErrorInfo } from "react";

import {
  EnhancedErrorBoundary,
  ErrorBoundaryPresets,
} from "./error/EnhancedErrorBoundary";

import type { AppError } from "@/types/errors";
import { ErrorCategory } from "@/types/errors";

import { getWalletErrorMessage } from "@/utils/errorHandling";
import { ErrorFactory } from "@/utils/errorFactory";
import { logger } from "@/utils/logger";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: AppError) => void;
  category?: ErrorCategory;
  enableRetry?: boolean;
  maxRetries?: number;
}

interface State {
  hasError: boolean;
  error: AppError | null;
}

const DEFAULT_ERROR_MESSAGE = "An unexpected error occurred";

/**
 * @deprecated Use EnhancedErrorBoundary or specific error boundaries instead.
 * This component is maintained for backward compatibility.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      error: ErrorFactory.fromError(error, ErrorCategory.UI),
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    logger.error("ErrorBoundary caught an error:", {
      error,
      errorInfo,
    });
  }

  private handleRetry = (): void => {
    this.setState({
      hasError: false,
      error: null,
    });
  };

  private renderFallback(): ReactNode {
    const { fallback } = this.props;
    const { error } = this.state;

    if (fallback) {
      return fallback;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
              <svg
                className="h-8 w-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>

            <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
              Something went wrong
            </h2>

            <p className="mb-6 text-gray-600 dark:text-gray-300">
              {error
                ? getWalletErrorMessage(error)
                : DEFAULT_ERROR_MESSAGE}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700"
            >
              Reload Page
            </button>

            <button
              type="button"
              onClick={this.handleRetry}
              className="ml-3 rounded-lg bg-gray-200 px-4 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  render(): ReactNode {
    const {
      children,
      category,
      fallback,
      onError,
      enableRetry,
      maxRetries,
    } = this.props;

    // Use the enhanced boundary when a category is specified.
    if (category) {
      return (
        <EnhancedErrorBoundary
          category={category}
          fallback={fallback}
          onError={onError}
          enableRetry={enableRetry}
          maxRetries={maxRetries}
        >
          {children}
        </EnhancedErrorBoundary>
      );
    }

    // Preserve the legacy fallback behavior.
    if (this.state.hasError) {
      return this.renderFallback();
    }

    return children;
  }
}

// Export the enhanced error boundary and presets for convenience.
export { EnhancedErrorBoundary, ErrorBoundaryPresets };

export default ErrorBoundary;
