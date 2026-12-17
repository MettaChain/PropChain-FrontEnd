import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { shouldUseMocks, fetchPropertiesFromApi } from '../propertyApiClient.js';

const originalEnv = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv };
  delete process.env.NEXT_PUBLIC_PROPERTY_API_URL;
  delete process.env.NEXT_PUBLIC_USE_MOCKS;
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
});

describe('property API client (#1556)', () => {
  it('shouldUseMocks is true when no API URL is configured', () => {
    expect(shouldUseMocks()).toBe(true);
  });

  it('shouldUseMocks is false when an API URL is configured and mocks are off', () => {
    process.env.NEXT_PUBLIC_PROPERTY_API_URL = 'https://api.example.com';
    process.env.NEXT_PUBLIC_USE_MOCKS = 'false';
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../propertyApiClient.js');
    expect(mod.shouldUseMocks()).toBe(false);
  });

  it('shouldUseMocks is true when USE_MOCKS=true even with an API URL', () => {
    process.env.NEXT_PUBLIC_PROPERTY_API_URL = 'https://api.example.com';
    process.env.NEXT_PUBLIC_USE_MOCKS = 'true';
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('../propertyApiClient.js');
    expect(mod.shouldUseMocks()).toBe(true);
  });

  it('fetchPropertiesFromApi throws when no API URL is configured', async () => {
    await expect(fetchPropertiesFromApi()).rejects.toThrow(
      'NEXT_PUBLIC_PROPERTY_API_URL is not configured',
    );
  });

  it('fetchPropertiesFromApi returns parsed properties on success', async () => {
    process.env.NEXT_PUBLIC_PROPERTY_API_URL = 'https://api.example.com';
    const expected = [{ id: 'p1', name: 'Property One' }];
    const json = jest.fn().mockResolvedValue(expected);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: 'OK',
      json,
    } as Response);

    const result = await fetchPropertiesFromApi();

    expect(fetch).toHaveBeenCalledWith('https://api.example.com/properties', {
      headers: { Accept: 'application/json' },
    });
    expect(result).toEqual(expected);
  });

  it('fetchPropertiesFromApi throws on a non-ok response', async () => {
    process.env.NEXT_PUBLIC_PROPERTY_API_URL = 'https://api.example.com';
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    } as Response);

    await expect(fetchPropertiesFromApi()).rejects.toThrow(
      'Property API request failed: 500 Internal Server Error',
    );
  });
});
