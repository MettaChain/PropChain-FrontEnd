/**
 * Strengthened tests for src/config/env/ — issue #1583
 *
 * Covers:
 * - validateEnv() returns safe defaults when no env vars are set
 * - validateEnv() picks up NEXT_PUBLIC_APP_NAME from process.env
 * - validateEnv() applies correct defaults for NODE_ENV, debug mode, maintenance mode
 * - getSupportedLocales() returns an array of locale strings
 * - getDefaultLocale() returns "en" by default
 * - isEnvironment() detects the current environment correctly
 * - getRpcUrl() returns undefined when the RPC URL is not configured
 * - initEnv() exhibits singleton behaviour (returns same object on repeated calls)
 * - validateEnv() throws when required format constraints fail (invalid URL)
 * - validateEnvRequirements() throws for staging env when ETHEREUM_MAINNET_RPC_URL missing
 */

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('@/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Save the full process.env, run a callback with a clean slate, then restore.
 * This prevents cross-test pollution of the module-level singleton.
 */
function withCleanEnv(
  vars: Record<string, string | undefined>,
  fn: () => void | Promise<void>
): void | Promise<void> {
  const saved = { ...process.env };

  // Clear all env vars that the schema reads so defaults kick in
  const keysToRemove = [
    'NEXT_PUBLIC_APP_NAME',
    'NEXT_PUBLIC_APP_URL',
    'NODE_ENV',
    'ANALYZE',
    'CSP_ENFORCE',
    'NEXT_PUBLIC_PROPERTY_API_URL',
    'NEXT_PUBLIC_ANALYTICS_API_URL',
    'ETHEREUM_MAINNET_RPC_URL',
    'POLYGON_MAINNET_RPC_URL',
    'BSC_MAINNET_RPC_URL',
    'NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID',
    'NEXT_PUBLIC_ANALYTICS_ENABLED',
    'NEXT_PUBLIC_ERROR_REPORTING_ENABLED',
    'NEXT_PUBLIC_DEBUG_MODE',
    'NEXT_PUBLIC_MAINTENANCE_MODE',
    'NEXT_PUBLIC_DEFAULT_LOCALE',
    'NEXT_PUBLIC_SUPPORTED_LOCALES',
    'NEXT_PUBLIC_GA_MEASUREMENT_ID',
    'NEXT_PUBLIC_SENTRY_DSN',
    'NEXT_PUBLIC_USE_MOCK_DATA',
    'NEXT_PUBLIC_SKIP_AUTH',
    'RATE_LIMIT_WINDOW_MS',
    'RATE_LIMIT_MAX_REQUESTS',
    'RATE_LIMIT_MAX_REQUESTS_PER_WALLET',
  ];

  keysToRemove.forEach((k) => delete process.env[k]);
  Object.assign(process.env, vars);

  const result = fn();
  if (result && typeof result.then === 'function') {
    return result.finally(() => {
      keysToRemove.forEach((k) => delete process.env[k]);
      Object.assign(process.env, saved);
    });
  }

  keysToRemove.forEach((k) => delete process.env[k]);
  Object.assign(process.env, saved);
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('validateEnv() (strengthened)', () => {
  it('returns NEXT_PUBLIC_APP_NAME default "PropChain" when env var not set', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_APP_NAME).toBe('PropChain');
      });
    });
  });

  it('returns NEXT_PUBLIC_APP_NAME from process.env when set', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NEXT_PUBLIC_APP_NAME: 'MyChain' }, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_APP_NAME).toBe('MyChain');
      });
    });
  });

  it('defaults NODE_ENV to "development"', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NODE_ENV).toBe('development');
      });
    });
  });

  it('defaults NEXT_PUBLIC_DEBUG_MODE to false', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_DEBUG_MODE).toBe(false);
      });
    });
  });

  it('enables debug mode when NEXT_PUBLIC_DEBUG_MODE=true', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NEXT_PUBLIC_DEBUG_MODE: 'true' }, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_DEBUG_MODE).toBe(true);
      });
    });
  });

  it('defaults NEXT_PUBLIC_MAINTENANCE_MODE to false', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_MAINTENANCE_MODE).toBe(false);
      });
    });
  });

  it('enables maintenance mode when NEXT_PUBLIC_MAINTENANCE_MODE=true', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NEXT_PUBLIC_MAINTENANCE_MODE: 'true' }, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_MAINTENANCE_MODE).toBe(true);
      });
    });
  });

  it('defaults NEXT_PUBLIC_APP_URL to "http://localhost:3000/"', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_APP_URL).toBe('http://localhost:3000/');
      });
    });
  });

  it('defaults NEXT_PUBLIC_DEFAULT_LOCALE to "en"', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_DEFAULT_LOCALE).toBe('en');
      });
    });
  });

  it('defaults NEXT_PUBLIC_SUPPORTED_LOCALES to "en,es,fr,de,zh,ar,he"', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.NEXT_PUBLIC_SUPPORTED_LOCALES).toBe('en,es,fr,de,zh,ar,he');
      });
    });
  });

  it('throws when NEXT_PUBLIC_APP_URL is not a valid URL', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NEXT_PUBLIC_APP_URL: 'not-a-url' }, () => {
        const { validateEnv } = require('@/config/env/schema');
        expect(() => validateEnv()).toThrow(/Environment validation failed/i);
      });
    });
  });

  it('throws when NODE_ENV is an unrecognised value', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NODE_ENV: 'unknown' }, () => {
        const { validateEnv } = require('@/config/env/schema');
        expect(() => validateEnv()).toThrow(/Environment validation failed/i);
      });
    });
  });

  it('defaults rate-limit window to 900000 ms', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.RATE_LIMIT_WINDOW_MS).toBe(900_000);
      });
    });
  });

  it('defaults RATE_LIMIT_MAX_REQUESTS to 100', () => {
    jest.isolateModules(() => {
      withCleanEnv({}, () => {
        const { validateEnv } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(cfg.RATE_LIMIT_MAX_REQUESTS).toBe(100);
      });
    });
  });
});

describe('validateEnvRequirements() (strengthened)', () => {
  it('throws for staging when ETHEREUM_MAINNET_RPC_URL is missing', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NODE_ENV: 'staging' }, () => {
        const { validateEnv, validateEnvRequirements } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(() => validateEnvRequirements(cfg)).toThrow(
          /Environment-specific requirements for 'staging' are not met/i
        );
      });
    });
  });

  it('throws for staging when NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is missing', () => {
    jest.isolateModules(() => {
      withCleanEnv({
        NODE_ENV: 'staging',
        ETHEREUM_MAINNET_RPC_URL: 'https://eth-mainnet.example.com',
        // No WALLETCONNECT_PROJECT_ID
      }, () => {
        const { validateEnv, validateEnvRequirements } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(() => validateEnvRequirements(cfg)).toThrow(
          /Environment-specific requirements for 'staging' are not met/i
        );
      });
    });
  });

  it('does not throw for staging when both required vars are present', () => {
    jest.isolateModules(() => {
      withCleanEnv({
        NODE_ENV: 'staging',
        ETHEREUM_MAINNET_RPC_URL: 'https://eth-mainnet.example.com',
        NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: 'wc-project-id-123',
      }, () => {
        const { validateEnv, validateEnvRequirements } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(() => validateEnvRequirements(cfg)).not.toThrow();
      });
    });
  });

  it('does not throw for development with no extra vars', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NODE_ENV: 'development' }, () => {
        const { validateEnv, validateEnvRequirements } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(() => validateEnvRequirements(cfg)).not.toThrow();
      });
    });
  });

  it('does not throw for production even when RPC URLs are missing (warns only)', () => {
    jest.isolateModules(() => {
      withCleanEnv({ NODE_ENV: 'production' }, () => {
        const { validateEnv, validateEnvRequirements } = require('@/config/env/schema');
        const cfg = validateEnv();
        expect(() => validateEnvRequirements(cfg)).not.toThrow();
      });
    });
  });
});

describe('config/env/index.ts helper functions (strengthened)', () => {
  describe('getSupportedLocales()', () => {
    it('returns an array of locale strings', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { getSupportedLocales } = require('@/config/env');
          const locales = getSupportedLocales();
          expect(Array.isArray(locales)).toBe(true);
          expect(locales.length).toBeGreaterThan(0);
          locales.forEach((l: unknown) => expect(typeof l).toBe('string'));
        });
      });
    });

    it('includes "en" in the default supported locales', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { getSupportedLocales } = require('@/config/env');
          expect(getSupportedLocales()).toContain('en');
        });
      });
    });

    it('splits custom locale string correctly', () => {
      jest.isolateModules(() => {
        withCleanEnv({ NEXT_PUBLIC_SUPPORTED_LOCALES: 'en, fr, de' }, () => {
          const { getSupportedLocales } = require('@/config/env');
          const locales = getSupportedLocales();
          expect(locales).toEqual(['en', 'fr', 'de']);
        });
      });
    });
  });

  describe('getDefaultLocale()', () => {
    it('returns "en" when no locale env var is set', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { getDefaultLocale } = require('@/config/env');
          expect(getDefaultLocale()).toBe('en');
        });
      });
    });

    it('returns the value of NEXT_PUBLIC_DEFAULT_LOCALE when set', () => {
      jest.isolateModules(() => {
        withCleanEnv({ NEXT_PUBLIC_DEFAULT_LOCALE: 'fr' }, () => {
          const { getDefaultLocale } = require('@/config/env');
          expect(getDefaultLocale()).toBe('fr');
        });
      });
    });
  });

  describe('isEnvironment()', () => {
    it('returns true for "development" in a development environment', () => {
      jest.isolateModules(() => {
        withCleanEnv({ NODE_ENV: 'development' }, () => {
          const { isEnvironment } = require('@/config/env');
          expect(isEnvironment('development')).toBe(true);
        });
      });
    });

    it('returns false for "production" in a development environment', () => {
      jest.isolateModules(() => {
        withCleanEnv({ NODE_ENV: 'development' }, () => {
          const { isEnvironment } = require('@/config/env');
          expect(isEnvironment('production')).toBe(false);
        });
      });
    });

    it('returns true for "staging" in a staging environment', () => {
      jest.isolateModules(() => {
        withCleanEnv({
          NODE_ENV: 'staging',
          ETHEREUM_MAINNET_RPC_URL: 'https://eth.example.com',
          NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: 'proj-id',
        }, () => {
          const { isEnvironment } = require('@/config/env');
          expect(isEnvironment('staging')).toBe(true);
        });
      });
    });
  });

  describe('getRpcUrl()', () => {
    it('returns undefined for ethereum when ETHEREUM_MAINNET_RPC_URL is not set', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { getRpcUrl } = require('@/config/env');
          expect(getRpcUrl('ethereum')).toBeUndefined();
        });
      });
    });

    it('returns undefined for polygon when POLYGON_MAINNET_RPC_URL is not set', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { getRpcUrl } = require('@/config/env');
          expect(getRpcUrl('polygon')).toBeUndefined();
        });
      });
    });

    it('returns the configured RPC URL for ethereum', () => {
      jest.isolateModules(() => {
        withCleanEnv({
          ETHEREUM_MAINNET_RPC_URL: 'https://eth-rpc.example.com',
        }, () => {
          const { getRpcUrl } = require('@/config/env');
          expect(getRpcUrl('ethereum')).toBe('https://eth-rpc.example.com');
        });
      });
    });
  });

  describe('initEnv() singleton behaviour', () => {
    it('returns the same object on repeated calls within the same module instance', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { initEnv } = require('@/config/env');
          const first = initEnv();
          const second = initEnv();
          // Same reference means the singleton was returned, not re-validated
          expect(first).toBe(second);
        });
      });
    });

    it('returns an object with expected default keys', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { initEnv } = require('@/config/env');
          const cfg = initEnv();
          expect(cfg).toHaveProperty('NEXT_PUBLIC_APP_NAME');
          expect(cfg).toHaveProperty('NODE_ENV');
          expect(cfg).toHaveProperty('NEXT_PUBLIC_DEBUG_MODE');
          expect(cfg).toHaveProperty('NEXT_PUBLIC_MAINTENANCE_MODE');
          expect(cfg).toHaveProperty('NEXT_PUBLIC_DEFAULT_LOCALE');
        });
      });
    });
  });

  describe('getEnvConfig()', () => {
    it('returns the same config as initEnv()', () => {
      jest.isolateModules(() => {
        withCleanEnv({}, () => {
          const { initEnv, getEnvConfig } = require('@/config/env');
          const fromInit = initEnv();
          const fromGet = getEnvConfig();
          expect(fromGet).toBe(fromInit);
        });
      });
    });
  });
});
