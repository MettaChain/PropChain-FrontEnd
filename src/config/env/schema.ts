import {z} from "zod";

/**
 * Environment variable validation schema using Zod
 * This schema defines all required and optional environment variables
 * with their validation rules
 */

// Define the environment schema
const envSchema = z.object({
  // Authentication / CSRF
  //
  // Both were previously validated only by scripts/validate-env.js, never at
  // runtime, so a deployment could boot with an unset or too-short secret and
  // fail closed later (#1089). Optional at the base so local development and
  // tests are unaffected; required per environment below.
  AUTH_SECRET: z.string().min(32).optional(),
  CSRF_SECRET: z.string().min(1).optional(),

  // Application General Settings
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("PropChain"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000/"),
  NODE_ENV: z
    .enum(["development", "staging", "production"])
    .default("development"),
  ANALYZE: z.string().optional().default("false"),
  // Issue #1107 — secure default. Only "true"/"false" are accepted (empty =
  // unset). When unset, CSP is enforced in production/staging and disabled in
  // development, mirroring resolveCspEnforcement() in src/middleware.ts.
  CSP_ENFORCE: z
    .string()
    .refine((val) => val === "" || val === "true" || val === "false", {
      message: 'CSP_ENFORCE must be "true" or "false"',
    })
    .optional()
    .transform((val) => {
      if (val === "true") return true;
      if (val === "false") return false;
      // String() first: Next.js types NODE_ENV as a literal union without
      // "staging", which would make the comparison a TS2367 error.
      const nodeEnv = String(process.env.NODE_ENV);
      return nodeEnv === "production" || nodeEnv === "staging";
    }),

  // API Configurations
  NEXT_PUBLIC_PROPERTY_API_URL: z.string().url().optional(),
  NEXT_PUBLIC_ANALYTICS_API_URL: z.string().url().optional(),
  ERROR_REPORTING_ENDPOINT: z.string().url().optional(),
  ERROR_REPORTING_API_KEY: z.string().optional(),

  // Web3 / Blockchain RPC Configurations
  ETHEREUM_MAINNET_RPC_URL: z.string().url().optional(),
  POLYGON_MAINNET_RPC_URL: z.string().url().optional(),
  BSC_MAINNET_RPC_URL: z.string().url().optional(),
  LOCAL_RPC_URL: z.string().url().optional(),

  // Wallet Connect Configuration
  NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: z.string().optional(),

  // Feature Flags
  NEXT_PUBLIC_ANALYTICS_ENABLED: z
    .string()
    .transform((val) => val === "true")
    .default(false),
  NEXT_PUBLIC_ERROR_REPORTING_ENABLED: z
    .string()
    .transform((val) => val === "true")
    .default(true),
  NEXT_PUBLIC_DEBUG_MODE: z
    .string()
    .transform((val) => val === "true")
    .default(false),
  NEXT_PUBLIC_MAINTENANCE_MODE: z
    .string()
    .transform((val) => val === "true")
    .default(false),
  // Gates demo/QA-only routes (/error-test, /i18n-demo, /performance,
  // /ux-improvements-demo, /mobile-properties). Off by default so they 404 in
  // production; flip on for local development (issue #1082).
  NEXT_PUBLIC_ENABLE_DEMOS: z
    .string()
    .transform((val) => val === "true")
    .default(false),

  // Internationalization (i18n)
  NEXT_PUBLIC_DEFAULT_LOCALE: z.string().default("en"),
  NEXT_PUBLIC_SUPPORTED_LOCALES: z.string().default("en,es,fr,de,zh,ar,he"),

  // External Services (Optional)
  NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().optional(),
  NEXT_PUBLIC_SENTRY_DSN: z.string().optional(),
  // Public IPFS gateway used for on-chain property assets. Emitted as a
  // preconnect hint in the root layout (issue #1071) when set.
  NEXT_PUBLIC_IPFS_GATEWAY: z.string().url().optional(),

  // Development/Testing Only
  NEXT_PUBLIC_USE_MOCK_DATA: z
    .string()
    .transform((val) => val === "true")
    .default(false),
  NEXT_PUBLIC_SKIP_AUTH: z
    .string()
    .transform((val) => val === "true")
    .default(false),

  // Rate Limiting Configuration
  RATE_LIMIT_WINDOW_MS: z
    .string()
    .transform((val: string) => parseInt(val, 10))
    .default(900000), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: z
    .string()
    .transform((val: string) => parseInt(val, 10))
    .default(100), // 100 requests per window
  RATE_LIMIT_MAX_REQUESTS_PER_WALLET: z
    .string()
    .transform((val: string) => parseInt(val, 10))
    .default(50), // 50 requests per wallet per window

  // Upstash Redis Configuration
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),

  // Self-hosted Redis (src/lib/redis.ts)
  //
  // Defaults mirror the fallbacks already hardcoded at the call site, so the
  // schema describes what the code actually does rather than introducing a
  // second, different default (#1088).
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z
    .string()
    .transform((val: string) => parseInt(val, 10))
    .default(6379),
  REDIS_DB: z
    .string()
    .transform((val: string) => parseInt(val, 10))
    .default(0),
  REDIS_PASSWORD: z.string().optional(),

  // On-chain cache invalidation (src/lib/blockchainCacheInvalidator.ts,
  // src/lib/initRedisCache.ts). Both are read together and the call site guards
  // on both being present, so both stay optional.
  BLOCKCHAIN_RPC_URL: z.string().url().optional(),
  PROPERTY_CONTRACT_ADDRESS: z.string().optional(),

  // Batch purchase contract (src/config/batchPurchase.ts)
  NEXT_PUBLIC_BATCH_PURCHASE_ADDRESS: z.string().optional(),

  // Wallet mocking for local development (src/config/wagmi.ts)
  NEXT_PUBLIC_MOCK_WALLET: z
    .string()
    .transform((val) => val === "true")
    .default(false),

  // Phishing protection (src/utils/security/phishingProtection.ts)
  NEXT_PUBLIC_MANIFEST_SIGNING_KEY: z.string().optional(),
  NEXT_PUBLIC_PHISHING_MANIFEST_URL: z.string().url().optional(),

  // Address screening (src/app/api/security/address-check/route.ts)
  CHAINALYSIS_API_KEY: z.string().optional(),
});

/**
 * Schema for environment-specific validation
 * Different environments may have different requirements
 */
const envRequirementsSchema = z.object({
  development: z.object({
    // Development-specific requirements (usually none required)
    ETHEREUM_MAINNET_RPC_URL: z.string().url().optional(),
  }),
  staging: z.object({
    // Staging requires valid RPC URLs
    ETHEREUM_MAINNET_RPC_URL: z.string().url(),
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: z.string(),
    AUTH_SECRET: z.string().min(32),
    CSRF_SECRET: z.string().min(1),
  }),
  production: z.object({
    // Production environment can be run without all live configuration during build/test,
    // but these values are recommended to operate full Web3 features.
    ETHEREUM_MAINNET_RPC_URL: z.string().url().optional(),
    POLYGON_MAINNET_RPC_URL: z.string().url().optional(),
    BSC_MAINNET_RPC_URL: z.string().url().optional(),
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID: z.string().min(1).optional(),
    // Mandatory in production: auth cookies cannot be signed and CSRF tokens
    // cannot be minted without them.
    AUTH_SECRET: z.string().min(32),
    CSRF_SECRET: z.string().min(1),
  }),
});

/**
 * Type for the validated environment variables
 */
export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Type for environment-specific requirements
 */
export type EnvRequirements = z.infer<typeof envRequirementsSchema>;

export const PUBLIC_ENV_PREFIX = "NEXT_PUBLIC_";

/**
 * Public variables that must be set in the current environment.
 *
 * Development falls back to localhost defaults, so no public variable is
 * mandatory there. Staging and production must supply the app URL explicitly
 * because the localhost fallback would point users at the wrong host.
 */
export function getRequiredPublicEnvKeys(
  nodeEnv: EnvConfig["NODE_ENV"],
): string[] {
  switch (nodeEnv) {
    case "production":
      return ["NEXT_PUBLIC_APP_URL"];
    case "staging":
      return ["NEXT_PUBLIC_APP_URL", "NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID"];
    default:
      return [];
  }
}

/**
 * Returns the required public variables that are missing or blank.
 */
export function findMissingPublicEnvVars(
  rawEnv: Record<string, string | undefined> = process.env,
  requiredKeys: readonly string[] = [],
): string[] {
  return requiredKeys.filter((key) => {
    const value = rawEnv[key];
    return typeof value !== "string" || value.trim() === "";
  });
}

/**
 * Fails fast with one clear message per missing public variable.
 * @throws Error listing every missing variable and how to set it
 */
export function validateRequiredPublicEnv(
  requiredKeys: readonly string[],
  rawEnv: Record<string, string | undefined> = process.env,
): void {
  if (requiredKeys.length === 0) return;

  const missing = findMissingPublicEnvVars(rawEnv, requiredKeys);
  if (missing.length === 0) return;

  const lines = missing.map(
    (key) => `  - ${key} is missing. Set ${key} in .env.local (see .env.example).`,
  );

  throw new Error(
    `Missing required public environment variable(s):\n${lines.join("\n")}`,
  );
}

/**
 * Validates the environment variables against the schema
 * @param rawEnv - environment source, defaults to process.env
 * @returns Validated environment configuration
 * @throws Error if validation fails, with one clear line per bad variable
 */
export function validateEnv(rawEnv: Record<string, string | undefined> = process.env): EnvConfig {
  const result = envSchema.safeParse(rawEnv);

  if (!result.success) {
    const errors = result.error.issues
      .map((err) => {
        const key = err.path.join(".");
        const isPublic = key.startsWith(PUBLIC_ENV_PREFIX);
        const rawValue = rawEnv[key];
        const isMissing =
          err.code === "invalid_type" &&
          (rawValue === undefined || rawValue === "");
        if (isMissing) {
          return `  - ${key} is missing. Set ${key} in .env.local (see .env.example).`;
        }
        return `  - ${key}: ${err.message}${isPublic ? " (public env var)" : ""}`;
      })
      .join("\n");
    throw new Error(`Environment validation failed:\n${errors}`);
  }

  return result.data;
}

/**
 * Validates environment-specific requirements
 * @param config - The validated environment configuration
 * @throws Error if environment-specific requirements are not met
 */
export function validateEnvRequirements(
  config: EnvConfig,
  onWarn: (message: string) => void = () => {},
): void {
  const env = config.NODE_ENV;
  const requirements = envRequirementsSchema.shape[env];

  const result = requirements.safeParse(config);

  if (!result.success) {
    const errors = result.error.issues
      .map((err) => `${err.path.join(".")}: ${err.message}`)
      .join("\n");

    if (env === 'production') {
      onWarn(
        `Environment-specific requirements for 'production' are not fully met:\n${errors}`
      );
      return;
    }

    throw new Error(
      `Environment-specific requirements for '${env}' are not met:\n${errors}`,
    );
  }
}

/**
 * Gets a description of each environment variable for documentation
 */
export const envVariableDescriptions: Record<keyof EnvConfig, string> = {
  AUTH_SECRET:
    "Secret used to sign and verify auth-token cookies (>= 32 chars, server-side only)",
  CSRF_SECRET: "HMAC signing secret for CSRF tokens (fails closed when unset)",
  NEXT_PUBLIC_APP_NAME: "Application name displayed in UI",
  NEXT_PUBLIC_APP_URL:
    "Base URL for the application (include protocol and trailing slash)",
  NODE_ENV: "Current deployment environment (development, staging, production)",
  ANALYZE: 'Enable build analysis (set to "true" for bundle analysis)',
  CSP_ENFORCE:
    'Enable CSP enforcement. Secure default (#1107): enforced in production/staging when unset; set "false" to opt out',
  NEXT_PUBLIC_PROPERTY_API_URL:
    "Property API endpoint for fetching property data",
  NEXT_PUBLIC_ANALYTICS_API_URL: "Analytics API endpoint",
  ERROR_REPORTING_ENDPOINT: "Server-side error reporting destination",
  ERROR_REPORTING_API_KEY: "Bearer token for the error reporting destination",
  ETHEREUM_MAINNET_RPC_URL: "Ethereum Mainnet RPC URL",
  POLYGON_MAINNET_RPC_URL: "Polygon Mainnet RPC URL",
  BSC_MAINNET_RPC_URL: "Binance Smart Chain Mainnet RPC URL",
  LOCAL_RPC_URL: "Local Foundry/Anvil RPC URL for offline development (http://localhost:8545)",
  NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID:
    "WalletConnect Project ID (required for WalletConnect)",
  NEXT_PUBLIC_ANALYTICS_ENABLED: "Enable/disable analytics tracking",
  NEXT_PUBLIC_ERROR_REPORTING_ENABLED: "Enable/disable error reporting",
  NEXT_PUBLIC_DEBUG_MODE: "Enable/disable debug mode",
  NEXT_PUBLIC_MAINTENANCE_MODE: "Enable/disable maintenance mode",
  NEXT_PUBLIC_ENABLE_DEMOS:
    "Enable demo/QA routes (/error-test, /i18n-demo, /performance, /ux-improvements-demo, /mobile-properties)",
  NEXT_PUBLIC_DEFAULT_LOCALE: "Default language",
  NEXT_PUBLIC_SUPPORTED_LOCALES: "Supported locales (comma-separated)",
  NEXT_PUBLIC_GA_MEASUREMENT_ID: "Google Analytics Measurement ID",
  NEXT_PUBLIC_SENTRY_DSN: "Sentry DSN for error tracking",
  NEXT_PUBLIC_IPFS_GATEWAY:
    "Public IPFS gateway URL for on-chain property assets (preconnected in the root layout)",
  NEXT_PUBLIC_USE_MOCK_DATA: "Use mock data mode (bypasses real API calls)",
  NEXT_PUBLIC_SKIP_AUTH: "Skip authentication for development",
  RATE_LIMIT_WINDOW_MS: "Rate limit time window in milliseconds",
  RATE_LIMIT_MAX_REQUESTS: "Maximum requests per IP per window",
  RATE_LIMIT_MAX_REQUESTS_PER_WALLET: "Maximum requests per wallet per window",
  UPSTASH_REDIS_REST_URL: "Upstash Redis REST URL for distributed rate limiting",
  UPSTASH_REDIS_REST_TOKEN: "Upstash Redis REST token for distributed rate limiting",
  REDIS_HOST: "Self-hosted Redis hostname or IP",
  REDIS_PORT: "Self-hosted Redis port",
  REDIS_DB: "Self-hosted Redis database index",
  REDIS_PASSWORD: "Self-hosted Redis password (omit for an unauthenticated instance)",
  BLOCKCHAIN_RPC_URL:
    "RPC endpoint used by the on-chain cache invalidator (paired with PROPERTY_CONTRACT_ADDRESS)",
  PROPERTY_CONTRACT_ADDRESS:
    "Property contract address watched for cache invalidation events",
  NEXT_PUBLIC_BATCH_PURCHASE_ADDRESS: "Deployed BatchPurchase contract address",
  NEXT_PUBLIC_MOCK_WALLET:
    "Use the wagmi mock connector instead of a real wallet (local development only)",
  NEXT_PUBLIC_MANIFEST_SIGNING_KEY: "Public key used to verify the phishing manifest signature",
  NEXT_PUBLIC_PHISHING_MANIFEST_URL: "URL of the signed phishing-protection manifest",
  CHAINALYSIS_API_KEY: "API key for Chainalysis address screening",
};

/**
 * Variables that should be marked as sensitive
 */
export const sensitiveVariables: (keyof EnvConfig)[] = [
  "AUTH_SECRET",
  "CSRF_SECRET",
  "REDIS_PASSWORD",
  "CHAINALYSIS_API_KEY",
  "BLOCKCHAIN_RPC_URL",
  "ETHEREUM_MAINNET_RPC_URL",
  "POLYGON_MAINNET_RPC_URL",
  "BSC_MAINNET_RPC_URL",
  "NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID",
  "NEXT_PUBLIC_SENTRY_DSN",
  "ERROR_REPORTING_API_KEY",
];

export {envSchema, envRequirementsSchema};
