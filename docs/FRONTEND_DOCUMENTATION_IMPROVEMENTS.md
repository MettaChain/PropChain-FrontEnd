# Frontend Documentation Improvements

This document closes the documentation gaps tracked by:

- #1584 — setup and scripts
- #1585 — environment variables
- #1588 — wallet connector lazy loading
- #1590 — wallet connector testing

All commands below were checked against `package.json`, `scripts/`, `.env.example`, and the source in `src/`. The existing root files `README.md`, `WALLET_CONNECTOR_LAZY_LOADING.md`, and `WALLET_CONNECTOR_TESTING.md` remain valid as detailed references. Where this document and those files differ, prefer this document and the code.

---

## 1. Setup and Scripts (#1584)

### Prerequisites

- **Node.js 20 LTS or newer.** CI runs Node 20 (`.github/workflows`). The `README.md` still says v18+, but Node 20 is the tested version.
- **npm 10.9.0** (pinned by `packageManager` in `package.json`). Commit only `package-lock.json`; do not add other lockfiles.
- **Git**, and a browser wallet extension for manual wallet testing.
- Optional: Redis (or Upstash Redis) for caching and distributed rate limiting.

### Install and run

```bash
# 1. Clone and enter the repo
git clone https://github.com/MettaChain/PropChain-FrontEnd.git
cd PropChain-FrontEnd

# 2. Install dependencies from the lockfile
npm ci
# For local dependency changes, use: npm install

# 3. Create a local env file
cp .env.example .env.local
# Edit .env.local. See section 2 for variable details.

# 4. Validate the env file
npm run validate:env

# 5. Start the development server
npm run dev
```

The app is served at `http://localhost:3000`.

Optional setup steps:

```bash
# Generate typed contract hooks (src/generated.ts is not committed)
npm run contracts:generate

# Install the Playwright browser used by E2E tests
npm run test:e2e:install
```

### Script reference

| Command | What it does |
| --- | --- |
| `npm run dev` | Start Next.js in development mode with hot reload. |
| `npm run build` | Run `typecheck`, then create the production build. |
| `npm run build:analyze` | Build with bundle analysis enabled (`node scripts/run-analyze-build.mjs`). |
| `npm run typecheck` | Run `tsc --noEmit --incremental false`. |
| `npm run lint` | Run ESLint with zero warnings allowed, then check `package.json` key order. |
| `npm test` | Run Jest unit and component tests (watch disabled). |
| `npm run test:watch` | Run Jest in watch mode. |
| `npm run test:ci` | Run Jest with coverage in CI mode. |
| `npm run test:coverage` | Run Jest and write coverage output. |
| `npm run coverage:summary` | Write the coverage summary from Jest output. |
| `npm run test:e2e` | Run Playwright tests in `tests/e2e`. |
| `npm run test:e2e:ui` | Open the Playwright UI. |
| `npm run test:e2e:debug` | Run Playwright with the debugger. |
| `npm run test:e2e:install` | Install Playwright browsers. |
| `npm run test:e2e:mock` | Run the property purchase flow with mock services (`SKIP_WEBSERVER=true`). |
| `npm run test:cy:component` | Run Cypress component tests headlessly (also runs in CI). |
| `npm run test:cy:component:ui` | Open Cypress component tests in the UI. |
| `npm run test:cy` | Alias for `test:cy:component`. |
| `npm run test:cy:ui` | Open Cypress E2E in the UI. |
| `npm run storybook` | Start Storybook on port 6006. |
| `npm run build-storybook` | Build the static Storybook site. |
| `npm run test:storybook` | Run Storybook tests with Vitest. |
| `npm run validate:env` | Validate environment variables against `src/config/env/schema.ts`. |
| `npm run contracts:generate` | Regenerate wagmi hooks into `src/generated.ts`. |
| `npm run bundle:measure` | Run the wallet connector bundle size measurement script. |
| `npm run size` | Enforce `.size-limit.json` budgets after a production build. |
| `npm run perf:budgets` | Check performance budgets. |
| `npm run perf:ci` | Build, then check performance budgets. |
| `npm run security:check-globals` | Check for unintended globals exposed to the browser. |

### Lint, build, and test checks before pushing

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run size
```

Husky runs local git hooks. The pre-commit hook lints modified files, and the pre-push hook runs `tsc --noEmit` and matching unit tests. To skip the push hook in an emergency, set `SKIP_PREPUSH=1` on the `git push` command.

### Common setup problems

- **`npm ci` fails after `package-lock.json` changes:** run `npm install` once, commit the updated lockfile, then use `npm ci`.
- **WalletConnect reports a configuration error:** `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` is missing or still set to `your-walletconnect-project-id`. See section 2.
- **Checkout fails with a configuration error:** `NEXT_PUBLIC_BATCH_PURCHASE_ADDRESS` is unset. Set a deployed contract address in `.env.local`.
- **Build or typecheck fails on missing `src/generated.ts`:** run `npm run contracts:generate`.

---

## 2. Environment Variables (#1585)

Copy `.env.example` to `.env.local` and edit it. Never commit `.env.local` or real secrets.

Variables that start with `NEXT_PUBLIC_` are embedded into browser bundles and are public. Do not put secrets in them. Variables without that prefix are server-only.

### Required by environment

Validation is defined in `src/config/env/schema.ts` and run by `npm run validate:env`.

| Environment | Required variables |
| --- | --- |
| `development` | None. `ETHEREUM_MAINNET_RPC_URL` is optional. |
| `staging` | `ETHEREUM_MAINNET_RPC_URL` (valid URL), `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`, `AUTH_SECRET` (32+ characters), `CSRF_SECRET`. |
| `production` | `AUTH_SECRET` (32+ characters), `CSRF_SECRET`. RPC URLs and `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` are recommended for full Web3 features. |

`AUTH_SECRET` and `CSRF_SECRET` fail closed when missing: auth cookies cannot be signed and CSRF tokens cannot be minted. Generate them with:

```bash
openssl rand -hex 32
```

### Variable reference

#### Authentication and security

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `AUTH_SECRET` | No | — | Signs auth-token cookies. Minimum 32 characters. |
| `CSRF_SECRET` | No | — | Signs CSRF tokens. Required. |
| `CSP_ENFORCE` | No | Unset | `"true"` or `"false"`. When unset, CSP is enforced in production and staging and disabled in development. See `docs/csp.md`. |
| `NEXT_PUBLIC_MANIFEST_SIGNING_KEY` | Yes | — | Signer address for the signed phishing manifest. The CDN manifest is never fetched when this is unset. |
| `NEXT_PUBLIC_PHISHING_MANIFEST_URL` | Yes | Built-in default | Optional CDN URL for the signed phishing manifest. |
| `CHAINALYSIS_API_KEY` | No | — | Server-only key for address screening. |

#### Application settings

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_NAME` | Yes | `PropChain` | Name shown in the UI. |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000/` | Base URL. |
| `NODE_ENV` | No | `development` | `development`, `staging`, or `production`. Usually set by the runtime, not the file. |
| `ANALYZE` | No | `false` | Set `true` to enable build stats or bundle analysis in non-production builds. |
| `NEXT_PUBLIC_ENABLE_DEMOS` | Yes | `false` | Enables demo routes such as `/error-test`, `/i18n-demo`, `/performance`. Keep `false` in production. |

#### API and error reporting

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_PROPERTY_API_URL` | Yes | Example URL | Property API base URL. |
| `NEXT_PUBLIC_ANALYTICS_API_URL` | Yes | Example URL | Analytics API base URL. |
| `ERROR_REPORTING_ENDPOINT` | No | Example URL | Server endpoint that receives `POST /api/errors`. |
| `ERROR_REPORTING_API_KEY` | No | — | Optional bearer token for the error endpoint. |

#### Web3, RPC, and contracts

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `ETHEREUM_MAINNET_RPC_URL` | No | Example URL | Ethereum mainnet RPC. Required in staging. |
| `POLYGON_MAINNET_RPC_URL` | No | `https://polygon-rpc.com` | Polygon mainnet RPC. |
| `BSC_MAINNET_RPC_URL` | No | `https://bsc-dataseed.binance.org` | BSC mainnet RPC. |
| `LOCAL_RPC_URL` | No | `http://localhost:8545` | Local Anvil or Foundry RPC. |
| `BLOCKCHAIN_RPC_URL` | No | Example URL | RPC used for event listening and cache invalidation. |
| `PROPERTY_CONTRACT_ADDRESS` | No | Zero address | Property contract address for events. |
| `NEXT_PUBLIC_BATCH_PURCHASE_ADDRESS` | Yes | Empty | Deployed batch-purchase contract. Checkout fails closed when unset. |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Yes | `your-walletconnect-project-id` | Project ID from https://cloud.walletconnect.com. Required in staging. |

**WalletConnect variable-name caveat:** `src/lib/walletConnectors/walletconnect.ts` currently reads `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` (with an extra underscore between `WALLET` and `CONNECT`) and the optional RPC variables `NEXT_PUBLIC_ETHEREUM_RPC`, `NEXT_PUBLIC_POLYGON_RPC`, and `NEXT_PUBLIC_BSC_RPC`. `.env.example` and the Zod schema use `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`. Until the code and schema are aligned, set both project ID variables in environments that use WalletConnect:

```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-walletconnect-project-id
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your-walletconnect-project-id
# Optional WalletConnect RPC overrides (the connector has public fallbacks)
NEXT_PUBLIC_ETHEREUM_RPC=https://eth.llamarpc.com
NEXT_PUBLIC_POLYGON_RPC=https://polygon-rpc.com
NEXT_PUBLIC_BSC_RPC=https://bsc-dataseed.bnbchain.org
```

#### Caching and rate limiting

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `REDIS_HOST` | No | `localhost` | Self-hosted Redis host. |
| `REDIS_PORT` | No | `6379` | Self-hosted Redis port. |
| `REDIS_DB` | No | `0` | Redis database number. |
| `REDIS_PASSWORD` | No | — | Optional Redis password. |
| `UPSTASH_REDIS_REST_URL` | No | — | Upstash REST URL for distributed rate limiting. |
| `UPSTASH_REDIS_REST_TOKEN` | No | — | Upstash REST token. |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate limit window in milliseconds (15 minutes). |
| `RATE_LIMIT_MAX_REQUESTS` | No | `100` | Requests per IP per window. |
| `RATE_LIMIT_MAX_REQUESTS_PER_WALLET` | No | `50` | Requests per wallet per window. |

When Upstash is not set, the rate limiter falls back to in-memory storage, which is per instance.

#### Feature flags and i18n

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | Yes | `false` | Enables analytics tracking. |
| `NEXT_PUBLIC_ERROR_REPORTING_ENABLED` | Yes | `true` | Enables error reporting. |
| `NEXT_PUBLIC_DEBUG_MODE` | Yes | `false` | Shows extra logging. Do not enable in production. |
| `NEXT_PUBLIC_MAINTENANCE_MODE` | Yes | `false` | Shows maintenance mode. |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Yes | `en` | Default language. |
| `NEXT_PUBLIC_SUPPORTED_LOCALES` | Yes | `en,es,fr,de,zh,ar,he` | Comma-separated locale list. |

#### External services and development flags

| Variable | Public? | Default | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Yes | — | Optional Google Analytics ID. |
| `NEXT_PUBLIC_SENTRY_DSN` | Yes | — | Optional Sentry DSN. |
| `NEXT_PUBLIC_IPFS_GATEWAY` | Yes | `https://ipfs.io` | Public IPFS gateway. |
| `NEXT_PUBLIC_USE_MOCK_DATA` | Yes | `false` | Bypasses real API calls. Never enable in production. |
| `NEXT_PUBLIC_SKIP_AUTH` | Yes | `false` | Skips auth. Never enable in production. |
| `NEXT_PUBLIC_MOCK_WALLET` | Yes | `false` | Uses the mock wallet connector. Ignored when `NODE_ENV=production`. Never set in production builds. |

### Example `.env.local` for local development

```env
NEXT_PUBLIC_APP_NAME=PropChain
NEXT_PUBLIC_APP_URL=http://localhost:3000/
NODE_ENV=development
AUTH_SECRET=replace-with-openssl-rand-hex-32
CSRF_SECRET=replace-with-openssl-rand-hex-32
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-walletconnect-project-id
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your-walletconnect-project-id
NEXT_PUBLIC_PROPERTY_API_URL=https://api.propchain.example.com
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
```

### Verify the env file

```bash
npm run validate:env
```

The script loads the canonical Zod schema from `src/config/env/schema.ts`. It masks secrets in output and warns about placeholders such as `your-walletconnect-project-id`, `YOUR_INFURA_PROJECT_ID`, debug mode in production, demo routes in production, and disabled CSP in production. It exits with code `1` on validation failure.

---

## 3. Wallet Connector Lazy Loading (#1588)

### Current behavior

Wallet connector modules are loaded on demand, not on initial page load:

- `src/hooks/useWalletConnector.ts` exposes `connectWallet(walletId)` plus `connectMetaMask`, `connectCoinbase`, `connectWalletConnect`, `isLoadingConnector`, `connectorError`, and `clearError`.
- Each connector function uses a dynamic `import()` only when called:
  - `await import('@/lib/walletConnectors/metamask')`
  - `await import('@/lib/walletConnectors/coinbase')`
  - `await import('@/lib/walletConnectors/walletconnect')`
- `src/lib/walletConnectors/walletconnect.ts` also dynamically imports `@walletconnect/web3-provider` inside `connectWalletConnectWallet()`, so that SDK is not loaded until WalletConnect is selected.
- `src/components/WalletModal.tsx` uses the hook. It shows two loading states:
  1. `Loading wallet connector...` while the connector module loads.
  2. `Validating security...` while `validateWalletConnection` runs.
- Buttons are disabled while `isConnecting || isLoadingConnector` is true.
- `next.config.ts` lists `wagmi` and `viem` in `optimizePackageImports` and deliberately omits the wallet connector libraries so they can be split into on-demand chunks.

No connector SDK is imported at module scope in `src/components/WalletModal.tsx` or `src/hooks/useWalletConnector.ts`.

### Supported wallets and errors

| Wallet | Module | Not-installed error | Other handled errors |
| --- | --- | --- | --- |
| MetaMask | `src/lib/walletConnectors/metamask.ts` | `MetaMask is not installed...` or `MetaMask extension not detected...` | Code `4001` (user rejected), code `-32002` (request already pending), empty accounts, invalid chain ID. |
| Coinbase Wallet | `src/lib/walletConnectors/coinbase.ts` | `Coinbase Wallet is not installed...` or `Coinbase Wallet extension not detected...` | Code `4001`, `-32002`, empty accounts, invalid chain ID. |
| WalletConnect | `src/lib/walletConnectors/walletconnect.ts` | Project ID errors surface as `WalletConnect is not properly configured...` | User rejection, empty accounts, generic failure. Uses `window.__MOCK_WALLETCONNECT__` for E2E tests. |

MetaMask and Coinbase connectors use the injected `window.ethereum` provider. The Coinbase connector checks `window.ethereum.isCoinbaseWallet`.

### Usage example

```tsx
import { useWalletConnector } from '@/hooks/useWalletConnector';

export function ConnectButton() {
  const { connectWallet, isLoadingConnector, connectorError, clearError } =
    useWalletConnector();

  const handleConnect = async () => {
    clearError();
    try {
      const { address, chainId } = await connectWallet('metamask');
      console.log('Connected', address, chainId);
    } catch {
      // connectorError is set by the hook
    }
  };

  return (
    <>
      <button onClick={handleConnect} disabled={isLoadingConnector}>
        {isLoadingConnector ? 'Loading...' : 'Connect Wallet'}
      </button>
      {connectorError ? <p role="alert">{connectorError}</p> : null}
    </>
  );
}
```

### Performance impact and how to verify

The bundle figures in the older root docs (about 178 KB total SDK size, about 163 KB saved) are estimates from `scripts/measure-bundle-size.mjs`. The script hardcodes chunk estimates for MetaMask (45 KB), Coinbase (38 KB), and WalletConnect (95 KB) and compares them with a 15 KB loader estimate. Treat those numbers as planning figures, not measured production results.

To measure the real bundle:

```bash
npm run build
du -sh .next/static
npm run size          # enforce .size-limit.json budgets

# Optional analysis build
npm run build:analyze

# Wallet connector measurement script (runs build:analyze first)
npm run bundle:measure
```

To verify lazy loading in the browser:

1. Open DevTools → Network, filter to JS, and hard-reload the page.
2. Confirm no MetaMask, Coinbase, or WalletConnect chunk loads on initial load.
3. Click **Connect Wallet** and pick a wallet.
4. Confirm the connector chunk loads only after the click and that `Loading wallet connector...` appears.
5. Repeat a second time and confirm the chunk comes from cache.

### Known limitations

- The camelCase variable in `.env.example` and the underscore variable read by `walletconnect.ts` differ. See section 2.
- The older `WALLET_CONNECTOR_LAZY_LOADING.md` names `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` and shows `npm run build:analyze` as the measurement command. Use `npm run bundle:measure` for the comparison report.
- The script estimates and does not inspect actual chunk contents. Use `npm run size` and DevTools for real measurements.

---

## 4. Wallet Connector Testing (#1590)

### Automated tests

| Test file | Covers |
| --- | --- |
| `src/lib/walletConnectors/__tests__/walletConnectors.test.ts` | MetaMask, Coinbase, and WalletConnect connector modules: success, missing provider, wrong active provider, empty accounts, user rejection (`4001`), pending request (`-32002`), WalletConnect project ID handling, availability helpers. |
| `src/hooks/__tests__/useWalletConnector.test.ts` | Hook state, each connector method, `connectWallet` dispatch, unsupported wallet error, error state, `clearError`. |
| `src/components/__tests__/WalletModal.test.tsx` | Modal render, wallet detection and ordering, connection flow, connector and security loading states, disabled buttons, security pass/warn/block, error handling, edge cases, accessibility basics. |
| `src/components/__tests__/WalletModal.a11y.test.tsx` | Modal accessibility behavior. |
| `src/components/__tests__/WalletModal.blocked-validation.test.tsx` | Blocked security validation flow. |
| `src/components/__tests__/walletConnection.integration.test.tsx` | End-to-end connection flow with mocked providers and security. |
| `cypress/component/WalletConnector.cy.tsx` | `WalletConnector` component rendering, loading, disconnect, network info, KYC badge, error handling, responsiveness, keyboard navigation, ARIA labels. |

Focused commands:

```bash
# Connector module and hook tests
npx jest src/lib/walletConnectors/__tests__/walletConnectors.test.ts
npx jest src/hooks/__tests__/useWalletConnector.test.ts

# Modal and integration tests
npx jest src/components/__tests__/WalletModal.test.tsx
npx jest src/components/__tests__/WalletModal.a11y.test.tsx
npx jest src/components/__tests__/WalletModal.blocked-validation.test.tsx
npx jest src/components/__tests__/walletConnection.integration.test.tsx

# All unit/component tests
npm test

# Cypress component tests
npm run test:cy:component
```

### Manual test checklist

Use a browser with DevTools open. For WalletConnect, set a real project ID in both `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` and `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` before starting.

#### Lazy-loading checks

- [ ] Initial page load does not fetch MetaMask, Coinbase, or WalletConnect chunks.
- [ ] Clicking a wallet shows `Loading wallet connector...`.
- [ ] Security validation shows `Validating security...` after the connector resolves.
- [ ] A second connection attempt uses cached chunks.
- [ ] Wallet buttons are disabled while connecting.

#### MetaMask

- [ ] With MetaMask installed, connection returns an address and chain ID.
- [ ] With MetaMask missing or disabled, the user sees an install message and link.
- [ ] Rejecting the request shows the user-rejection error and allows retry.
- [ ] A second request while one is pending shows the pending error.

#### Coinbase Wallet

- [ ] With the Coinbase Wallet extension active, connection succeeds.
- [ ] Without it, the user sees the Coinbase install/not-detected message.
- [ ] Rejecting the request shows the user-rejection error.

#### WalletConnect

- [ ] With a valid project ID, the QR modal opens and connection succeeds after scanning.
- [ ] With no project ID, the user sees the configuration error.
- [ ] Rejecting on the mobile wallet shows the rejection message.

#### Security validation and errors

- [ ] Passing validation connects the wallet.
- [ ] Warnings are displayed but connection is allowed if the user proceeds.
- [ ] A blocked validation prevents connection and shows the reason.
- [ ] Reopening the modal clears stale error and security state.
- [ ] Unsupported chain IDs show an unsupported-network error.
- [ ] Keyboard users can open the modal, move focus to the close button, tab through wallet options, and close with Escape.

#### Mock wallet and E2E

- [ ] For local UI work without wallets, set `NEXT_PUBLIC_MOCK_WALLET=true` (ignored in production builds).
- [ ] E2E tests can set `window.__MOCK_WALLETCONNECT__ = { address, chainId }` to bypass the WalletConnect SDK.

### Example unit test

```ts
import { renderHook, act } from '@testing-library/react';
import { useWalletConnector } from '@/hooks/useWalletConnector';

jest.mock('@/lib/walletConnectors/metamask', () => ({
  connectMetaMaskWallet: jest.fn().mockResolvedValue({
    address: '0xabc',
    chainId: 1,
  }),
}));

it('connects MetaMask and clears the loading state', async () => {
  const { result } = renderHook(() => useWalletConnector());

  await act(async () => {
    await result.current.connectWallet('metamask');
  });

  expect(result.current.isLoadingConnector).toBe(false);
  expect(result.current.connectorError).toBeNull();
});
```

### Troubleshooting

- **Jest cannot resolve `@/` imports:** tests must run through Jest (`npm test` or `npx jest`), which maps `@/` to `src/` in `jest.config.js`.
- **WalletConnect tests fail on project ID:** the connector tests set and clear `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID` themselves. For manual runs, set both project ID variable names.
- **Cypress component tests fail to start:** run `npm ci` and make sure the component testing config is present; use `npm run test:cy:component:ui` to inspect failures interactively.
- **Tests pass locally but fail in CI:** CI uses Node 20 and runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:ci`, `npm run test:cy:component`, and `npm run build`. Run those commands with the same Node version.
