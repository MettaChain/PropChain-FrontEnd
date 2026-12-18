/**
 * Global API / network error normalization (#1612).
 *
 * Converts fetch failures, HTTP error responses, and unknown throws into a
 * stable ApiError shape with a safe user-facing message.
 */

export type ApiErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'RATE_LIMIT'
  | 'SERVER'
  | 'UNKNOWN';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number | null;
  readonly userMessage: string;
  readonly details?: unknown;

  constructor(
    message: string,
    options: {
      code?: ApiErrorCode;
      status?: number | null;
      userMessage?: string;
      details?: unknown;
      cause?: unknown;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = options.code ?? 'UNKNOWN';
    this.status = options.status ?? null;
    this.userMessage = options.userMessage ?? message;
    this.details = options.details;
    if (options.cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

const STATUS_MAP: Record<number, { code: ApiErrorCode; userMessage: string }> = {
  400: { code: 'VALIDATION', userMessage: 'The request was invalid. Please check your input and try again.' },
  401: { code: 'UNAUTHORIZED', userMessage: 'Your session has expired. Please sign in again.' },
  403: { code: 'FORBIDDEN', userMessage: 'You do not have permission to perform this action.' },
  404: { code: 'NOT_FOUND', userMessage: 'The requested resource was not found.' },
  408: { code: 'TIMEOUT', userMessage: 'The request timed out. Please try again.' },
  429: { code: 'RATE_LIMIT', userMessage: 'Too many requests. Please wait a moment and try again.' },
  500: { code: 'SERVER', userMessage: 'Something went wrong on our side. Please try again later.' },
  502: { code: 'SERVER', userMessage: 'The service is temporarily unavailable. Please try again later.' },
  503: { code: 'SERVER', userMessage: 'The service is temporarily unavailable. Please try again later.' },
  504: { code: 'TIMEOUT', userMessage: 'The request timed out. Please try again.' },
};

function messageFromBody(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;
  for (const key of ['message', 'error', 'detail', 'title']) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

/**
 * Map an HTTP status (and optional body) to a normalized ApiError.
 */
export function apiErrorFromResponse(
  status: number,
  statusText: string,
  body?: unknown,
): ApiError {
  const mapped = STATUS_MAP[status];
  const bodyMessage = messageFromBody(body);
  const code = mapped?.code ?? (status >= 500 ? 'SERVER' : 'UNKNOWN');
  const userMessage =
    bodyMessage ||
    mapped?.userMessage ||
    `Request failed (${status}${statusText ? ` ${statusText}` : ''}).`;

  return new ApiError(`HTTP ${status} ${statusText}`.trim(), {
    code,
    status,
    userMessage,
    details: body,
  });
}

/**
 * Normalize any thrown value into an ApiError with a safe userMessage.
 */
export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError('Request aborted', {
      code: 'TIMEOUT',
      userMessage: 'The request was cancelled or timed out.',
      cause: error,
    });
  }

  if (error instanceof TypeError) {
    // Typical offline / CORS / DNS failure from fetch()
    return new ApiError(error.message || 'Network error', {
      code: 'NETWORK',
      userMessage: 'Unable to reach the server. Check your connection and try again.',
      cause: error,
    });
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('failed to fetch') || lower.includes('network')) {
      return new ApiError(error.message, {
        code: 'NETWORK',
        userMessage: 'Unable to reach the server. Check your connection and try again.',
        cause: error,
      });
    }
    return new ApiError(error.message, {
      code: 'UNKNOWN',
      userMessage: error.message || 'An unexpected error occurred.',
      cause: error,
    });
  }

  return new ApiError('Unknown error', {
    code: 'UNKNOWN',
    userMessage: 'An unexpected error occurred.',
    details: error,
  });
}

/** Convenience: user-facing string from any thrown value. */
export function getApiUserMessage(error: unknown): string {
  return normalizeApiError(error).userMessage;
}
