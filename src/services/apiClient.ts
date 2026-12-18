/**
 * Thin fetch wrapper with global error normalization (#1612).
 */
import {
  ApiError,
  apiErrorFromResponse,
  normalizeApiError,
} from './apiErrors';

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  /** JSON body — serialized automatically. */
  json?: unknown;
  /** Raw body if you need non-JSON. */
  body?: BodyInit | null;
  /** Optional timeout in ms (AbortController). */
  timeoutMs?: number;
}

async function parseBody(res: Response): Promise<unknown> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return await res.json();
    } catch {
      return null;
    }
  }
  try {
    const text = await res.text();
    return text || null;
  } catch {
    return null;
  }
}

/**
 * Perform a request and return parsed JSON (or text). Throws ApiError on failure.
 */
export async function apiRequest<T = unknown>(
  input: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { json, timeoutMs, headers, body, signal, ...rest } = options;

  const controller = timeoutMs ? new AbortController() : null;
  const timeoutId =
    controller && timeoutMs
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : null;

  const mergedHeaders = new Headers(headers);
  let finalBody = body ?? null;
  if (json !== undefined) {
    if (!mergedHeaders.has('Content-Type')) {
      mergedHeaders.set('Content-Type', 'application/json');
    }
    finalBody = JSON.stringify(json);
  }
  if (!mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json');
  }

  try {
    const res = await fetch(input, {
      ...rest,
      headers: mergedHeaders,
      body: finalBody,
      signal: controller?.signal ?? signal,
    });

    const parsed = await parseBody(res);
    if (!res.ok) {
      throw apiErrorFromResponse(res.status, res.statusText, parsed);
    }
    return parsed as T;
  } catch (err) {
    throw normalizeApiError(err);
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }
}

export { ApiError, normalizeApiError, getApiUserMessage } from './apiErrors';
export { apiErrorFromResponse } from './apiErrors';
