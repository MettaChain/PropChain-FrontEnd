# Mocking and Local Overrides

This guide describes the mock paths present in the repository and how to use them
safely. Mocking is for local development and automated tests; never rely on mock
wallets for production transactions.

## 1. Wagmi mock wallet (local development)

The application supports a wagmi mock connector through
`NEXT_PUBLIC_MOCK_WALLET`.

| Setting | Behaviour |
| --- | --- |
| `NEXT_PUBLIC_MOCK_WALLET=true` | Selects the configured mock connector when running outside production. |
| unset or `false` | Uses the regular injected wallet connector. |
| `NODE_ENV=production` | Mock connector is disabled even if the flag is set. |

Add this to a local `.env.local` file:

```env
NEXT_PUBLIC_MOCK_WALLET=true
```

The default in `.env.example` is `false`. The guard is implemented by
`isMockWalletEnabled()` in `src/config/wagmi.ts`; the environment schema also
defaults the flag to false. Restart the dev server after changing environment
variables. Do not commit local environment files.

## 2. WalletConnect E2E mock

The WalletConnect adapter has a separate test seam for browser automation:
`window.__MOCK_WALLETCONNECT__`. It is not an environment variable and is not
the same as the wagmi mock flag.

A Playwright test can set it before application navigation:

```ts
await page.addInitScript(() => {
  (window as Window & {
    __MOCK_WALLETCONNECT__?: { address: string; chainId: number };
  }).__MOCK_WALLETCONNECT__ = {
    address: '0x9999999999999999999999999999999999999999',
    chainId: 1,
  };
});
```

The WalletConnect connector checks this value first and returns the supplied
address and chain ID without opening the QR flow. See
`tests/e2e/walletconnect-only.spec.ts` and
`src/lib/walletConnectors/__tests__/walletConnectors.test.ts`.

## 3. Run tests

The repository uses Jest for unit/integration tests, Playwright for E2E tests,
Cypress for component tests, and Vitest for Storybook tests.

```bash
# Unit and integration tests
npm test

# CI-style Jest run with coverage
npm run test:ci

# Browser E2E tests
npm run test:e2e

# Cypress component tests
npm run test:cy:component

# Storybook tests
npm run test:storybook
```

Install Playwright browsers when needed:

```bash
npx playwright install
```

## 4. Other environment flags

The environment schema defines additional development/testing switches:

- `NEXT_PUBLIC_USE_MOCK_DATA` (default `false`): documented in the schema as
  mock-data mode. Confirm the relevant feature's implementation before assuming
  it replaces a particular API request.
- `NEXT_PUBLIC_SKIP_AUTH` (default `false`): development/testing auth switch;
  do not enable it in a deployed environment.

These flags do not replace the wallet-specific controls described above.

## Safety and troubleshooting

- Use only throwaway test accounts and test networks while testing wallet flows.
- Keep `.env.local`, API credentials, and private keys out of Git.
- If the mock does not activate, verify `NEXT_PUBLIC_MOCK_WALLET=true`,
  `NODE_ENV` is not production, and restart the dev server.
- If the WalletConnect E2E path opens a QR modal, ensure the init script runs
  before navigation and sets `window.__MOCK_WALLETCONNECT__` on the page.
- If real wallets appear unexpectedly, inspect the active wagmi configuration
  in `src/config/wagmi.ts` and confirm the environment value was loaded.

## Source of truth

- `src/config/wagmi.ts` — development-only wagmi mock selection.
- `src/config/env/schema.ts` and `.env.example` — declared environment flags.
- `src/lib/walletConnectors/walletconnect.ts` — WalletConnect E2E seam.
- `tests/e2e/walletconnect-only.spec.ts` — browser test setup.
