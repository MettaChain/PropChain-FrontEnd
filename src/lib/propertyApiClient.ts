/**
 * Real fetch-based client for NEXT_PUBLIC_PROPERTY_API_URL. Services should
 * call this instead of returning MOCK_PROPERTIES directly. Mocks stay
 * available via NEXT_PUBLIC_USE_MOCKS for Storybook/tests, but the default
 * (unset) path now hits a real endpoint when the URL is configured.
 */
import type { Property } from '@/types/property';
import { parsePropertyList } from '@/types/api';
import { normalizeApiError } from '@/services/apiClient';

const API_URL = process.env.NEXT_PUBLIC_PROPERTY_API_URL;
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

/**
 * Whether the mock property dataset should be used instead of the live API.
 */
export function shouldUseMocks(): boolean {
  return USE_MOCKS || !API_URL;
}

/**
 * Fetches the property list from the configured property API.
 * Responses are validated and errors are normalized through the global API
 * error layer (#1612).
 */
export async function fetchPropertiesFromApi(): Promise<Property[]> {
  if (!API_URL) {
    throw normalizeApiError(
      new Error(
        'NEXT_PUBLIC_PROPERTY_API_URL is not configured; call shouldUseMocks() before fetching.',
      ),
    );
  }

  const res = await fetch(`${API_URL}/properties`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw normalizeApiError(
      new Error(`Property API request failed: ${res.status} ${res.statusText}`),
    );
  }

  const payload: unknown = await res.json();
  return parsePropertyList(payload);
}
