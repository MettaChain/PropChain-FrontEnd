# PropChain Frontend

> 🏠 **Decentralized Real Estate Platform** | Modern Web3 frontend for blockchain-powered property transactions

PropChain Frontend is a cutting-edge React/Next.js application that provides a seamless user interface for interacting with tokenized real estate assets on the blockchain. Our platform offers an intuitive way to browse, invest in, and manage property NFTs through a beautiful, responsive web interface.

Built with modern web technologies and Web3 integration, this frontend serves as the user-facing layer for decentralized real estate transactions, enabling users to connect their wallets, explore property listings, and execute smart contract interactions with ease.

## 🚀 Features

### Core Capabilities

- **🏠 Property Discovery**: Browse and search tokenized real estate properties with advanced filtering
- **💰 Wallet Integration**: Connect with MetaMask, Coinbase Wallet, or WalletConnect
- **⚙️ Optimized Developer Diagnostics**: Memoized error test scenarios for faster interactive debugging and smoother rendering
- **🎯 Route-Level Error Handling**: Full-page route fallback UI with retry and home navigation using `RouteErrorBoundary`
- **🔗 Smart Contract Interaction**: Execute property purchases, transfers, and management through intuitive UI
- **📊 Real-Time Data**: Live property valuations, market trends, and portfolio analytics
- **🔐 Web3 Authentication**: Secure wallet-based authentication with multi-network support
- **� Responsive Design**: Mobile-first design that works perfectly on all devices

### Advanced Features

- **🌐 Multi-Chain Support**: Switch between Ethereum, Polygon, and BNB Smart Chain (BSC) mainnets
- **📈 Portfolio Dashboard**: Track your real estate NFT investments and performance
- **🔍 Advanced Search**: Filter by location, price range, property type, and ROI metrics
- **�️ Security First**: Hardware wallet support and transaction verification
- **⚡ Lightning Fast**: Optimized performance with Next.js 15 and React 19

## 👥 Target Audience

This frontend is designed for:

- **Real Estate Investors** looking to diversify into blockchain property assets
- **Crypto Enthusiasts** seeking tangible real-world asset investments
- **Property Developers** wanting to tokenize their real estate projects
- **Real Estate Agents** adapting to the digital property marketplace
- **DeFi Users** exploring real estate as an alternative asset class

## 🛠️ Quick Start

### Prerequisites

Ensure you have the following installed:

- **Node.js** v18+ (LTS recommended)
- **npm** package manager (this repo pins `npm` via the `packageManager` field and only commits `package-lock.json` — CI runs `npm ci`)
- **Git** version control
- **Web3 Wallet** (MetaMask, Coinbase Wallet, or a WalletConnect-compatible wallet)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/MettaChain/PropChain-FrontEnd.git
cd PropChain-FrontEnd

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# 4. Start development server
npm run dev
```

The application will be available at `http://localhost:3000`.

## 🚀 Development & Deployment

### Development Environment

```bash
npm run dev          # Start development server with hot reload
npm run lint         # Run ESLint for code quality checks
npm run typecheck    # Run TypeScript type checking
```

### Mocking

For details on local mocking, see the [mocking documentation](./docs/mocking.md).

### Production Build

```bash
npm run build         # Build optimized production bundle (runs typecheck first)
npx next start        # Serve the built production bundle
npm run build:analyze # Analyze bundle size (webpack-bundle-analyzer)
```

### Testing Suite

```bash
npm test               # Run unit tests (Jest)
npm run test:watch     # Run tests in watch mode
npm run test:coverage  # Generate coverage report
npm run test:e2e       # Run end-to-end tests (Playwright)
npm run test:cy:component # Run component tests (Cypress) — also runs in CI
```

## 🌐 Network and Wallet Configuration

### Supported Networks

The app enables these EVM networks in `src/config/chains.ts` and `src/config/wagmi.ts`:

| Network | Chain ID | RPC variable | Block explorer |
| --- | ---: | --- | --- |
| Ethereum Mainnet | 1 | `ETHEREUM_MAINNET_RPC_URL` | <https://etherscan.io> |
| Polygon Mainnet | 137 | `POLYGON_MAINNET_RPC_URL` | <https://polygonscan.com> |
| BNB Smart Chain (BSC) Mainnet | 56 | `BSC_MAINNET_RPC_URL` | <https://bscscan.com> |

Public testnets (Sepolia, Mumbai/Amoy, or BSC Testnet) are not enabled. The wallet connection flow rejects any chain ID that is not in `CHAIN_CONFIG` and shows an unsupported-network error. The default chain is Ethereum Mainnet (chain ID 1).

Optional local and preview chains:

- **Foundry/Anvil (chain ID 31337)** is added when `LOCAL_RPC_URL` is set. Start the local node with `docker compose -f docker-compose.web3.yml up -d` and set `LOCAL_RPC_URL=http://localhost:8545`.
- **Hardhat Preview Fork (chain ID 31338)** is added when `NEXT_PUBLIC_PREVIEW_FORK_URL` is set. PR preview environments use this chain.

### Supported Wallets

The wallet modal (`src/components/WalletModal.tsx`) offers three connectors:

| Wallet | How it connects | Requirements |
| --- | --- | --- |
| MetaMask | Injected `window.ethereum` provider | MetaMask extension installed and enabled |
| Coinbase Wallet | Injected `window.ethereum` provider | Coinbase Wallet extension installed and enabled |
| WalletConnect | WalletConnect QR modal | `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` set to a real project ID |

The connector code is loaded only when the user selects a wallet. See [Wallet Compatibility Matrix](./docs/wallet-matrix.md) for the tested wallet matrix and [Wallet Connection Troubleshooting](./docs/wallet-connection-troubleshooting.md) for common fixes.

### Environment Configuration

Set the RPC and WalletConnect variables in `.env.local` (copy `.env.example` first):

```env
# RPC endpoints used by the app and server-side features
ETHEREUM_MAINNET_RPC_URL=https://mainnet.infura.io/v3/YOUR_INFURA_PROJECT_ID
POLYGON_MAINNET_RPC_URL=https://polygon-rpc.com
BSC_MAINNET_RPC_URL=https://bsc-dataseed.binance.org

# WalletConnect project ID from https://cloud.walletconnect.com
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-walletconnect-project-id

# Optional local Foundry/Anvil node (adds chain ID 31337)
# LOCAL_RPC_URL=http://localhost:8545

# Optional RPC overrides used by the WalletConnect connector
# NEXT_PUBLIC_ETHEREUM_RPC=https://eth.llamarpc.com
# NEXT_PUBLIC_POLYGON_RPC=https://polygon-rpc.com
# NEXT_PUBLIC_BSC_RPC=https://bsc-dataseed.bnbchain.org
```

`NEXT_PUBLIC_*` values are included in browser bundles. Do not put secrets in them. After editing `.env.local`, run `npm run validate:env` and restart the dev server. For the complete variable reference, see [Frontend Documentation Improvements](./docs/FRONTEND_DOCUMENTATION_IMPROVEMENTS.md#2-environment-variables-1585).

## 📚 Documentation & Resources

### Project Documentation

- **[Gallery](./docs/gallery.md)** - Reusable image gallery, empty states, theme support and types

- **[🔧 Mocking](./docs/mocking.md)** - Local mocking and development overrides
- **[🗄️ Cache API](./docs/cache-api.md)** - Caching model and invalidation rules
- **[🎣 Hooks Guide](./docs/hooks.md)** - Custom hooks reference
- **[🔌 Smart Contract Integration](./docs/smart-contract-integration.md)** - Contract wiring and ABIs
- **[⚡ Lazy Loading](./docs/lazy-loading-system.md)** - Bundle-splitting and lazy-loading patterns
- **[🔒 CSP & Security Headers](./docs/csp.md)** - Content Security Policy configuration
- **[🛡️ Phishing Denylist](./docs/phishing-denylist.md)** - Suspicious-domain protections
- **[🖼️ Gallery](./docs/gallery.md)** - Image gallery validation and translations
- **[💰 Investment Form](./docs/investment-form.md)** - Token purchase form, validation and accessibility

### Repository Structure

```text
PropChain-FrontEnd/
├── src/
│   ├── app/                 # Next.js App Router pages, layouts, loading/error files, and API routes
│   │   ├── api/             # Route handlers: auth, properties, cache, errors, security, transactions, revalidate
│   │   ├── properties/      # Property listing and /properties/[id] detail routes
│   │   ├── dashboard/       # Portfolio dashboard and saved searches
│   │   ├── admin/           # Admin verification pages
│   │   ├── developers/      # Developer and tokenize pages
│   │   ├── referral/        # Referral, leaderboard, and terms pages
│   │   ├── widget/          # Embed-code and investment-calculator widgets
│   │   └── ...              # Other routes such as alerts, compare, governance, transactions, and watchlist
│   ├── components/          # Reusable React components
│   │   ├── ui/              # Shared UI primitives (buttons, dialogs, skeletons, image wrappers)
│   │   ├── property/        # Property cards, galleries, maps, search, and filters
│   │   ├── dashboard/       # Dashboard widgets and charts
│   │   ├── wallet/          # Wallet dialog accessibility helpers
│   │   └── ...              # Feature groups such as gallery, kyc, layout, mobile, referral, security
│   ├── hooks/               # Custom React hooks for data, wallet, transactions, UI, and utility logic
│   ├── config/              # Chain, wallet, wagmi, ABI, contract, and environment configuration
│   │   └── env/             # Zod environment schema, validation, and introspection
│   ├── lib/                 # Shared services and helpers
│   │   ├── web3/            # Chain mismatch and wallet chain status helpers
│   │   ├── walletConnectors/# Lazy-loaded MetaMask, Coinbase, and WalletConnect connectors
│   │   └── ...              # Cache, Redis, CSRF, API clients, i18n, offline queue, and more
│   ├── providers/           # App-wide React providers (wagmi/chain-aware, query, viewport)
│   ├── features/            # Feature modules (error fallback, recovery, transaction a11y, web3 errors)
│   ├── services/            # API client and service helpers
│   ├── store/               # Zustand stores (wallet, transactions, portfolio, notifications, etc.)
│   ├── locales/             # Translation JSON grouped by locale
│   ├── types/               # Shared TypeScript types
│   ├── utils/               # Logging, security, formatting, and validation helpers
│   ├── styles/              # Lazy-loading and mobile styles
│   └── test/                # Jest test helpers and fixtures
├── public/                  # Static assets (icons, offline page, service worker)
├── docs/                    # Project documentation
├── tests/                   # Playwright E2E specs, fixtures, and mocks
├── cypress/                 # Cypress component tests and support files
├── ui-extensions/           # Optional UI extensions, styles, tests, and Storybook stories
├── scripts/                 # Build, env validation, coverage, and performance scripts
├── .github/                 # CI workflows and PR/issue templates
├── next.config.ts           # Next.js config: image hosts, headers, package imports, webpack splits
└── package.json             # Scripts, dependencies, and the pinned npm version
```

### Where to Look

| Task | Start here |
| --- | --- |
| Add or change a page | `src/app/<route>/page.tsx`; shared shell is `src/app/layout.tsx`; loading and error UI use `loading.tsx` and `error.tsx` |
| Add a UI component | `src/components/`; shared primitives are in `ui/`, property UI in `property/` |
| Add a data or transaction hook | `src/hooks/`; global state is in `src/store/` |
| Add a server endpoint | `src/app/api/<name>/route.ts`; shared API helpers are in `src/lib/` and `src/services/` |
| Change chain or wallet support | `src/config/chains.ts`, `src/config/wagmi.ts`, `src/components/WalletModal.tsx`, `src/hooks/useWalletConnector.ts` |
| Change contract ABIs or addresses | `src/config/abis.ts`, `src/config/batchPurchase.ts`, or `src/config/referralContracts.ts`; run `npm run contracts:generate` after ABI changes |
| Change environment variables | `.env.example` and `src/config/env/schema.ts`; run `npm run validate:env` |
| Add tests | Unit tests live in colocated `__tests__/` folders; browser E2E tests live in `tests/e2e/`; component tests live in `cypress/component/` |

### Web3 Layers

- **Configuration (`src/config/`)**: `chains.ts` defines supported chain IDs and metadata; `wagmi.ts` builds the wagmi chains, transports, and connectors; `wallets.ts` holds wallet extension detection patterns; `abis.ts`, `batchPurchase.ts`, and `referralContracts.ts` hold contract definitions.
- **Connection (`src/hooks/useWalletConnector.ts`)**: loads `src/lib/walletConnectors/metamask.ts`, `coinbase.ts`, or `walletconnect.ts` only when the user chooses a wallet. `useWalletHydration.ts` tracks when client-side wallet UI is hydrated.
- **UI (`src/components/`)**: `WalletModal`, `WalletConnector`, `WalletDisconnectedView`, `WalletConnectedView`, `NetworkSwitcher`, and `ChainMismatchBanner` handle connection, network display, and network switching.
- **Providers and state (`src/providers/`, `src/store/`)**: `ClientProviders` wraps the app with `WagmiProvider`, `QueryProvider`, and `ChainAwareProvider`. `walletStore.ts`, `transactionStore.ts`, and `transactionSecurityStore.ts` keep wallet and transaction state.
- **Chain helpers (`src/lib/web3/`)**: `chainMismatch.ts` and `useWalletChainStatus.ts` detect wrong or unsupported networks and describe recovery steps.
- **Contract clients (`src/lib/viem-client.ts`, `src/services/`)**: `viem-client.ts` creates low-level viem public clients for chain reads; service modules call the backend and contract helpers used by pages and hooks.

### Contributing

- **[🤝 Contributing Guide](./CONTRIBUTING.md)** - How to contribute effectively
- **Report Issues**: https://github.com/MettaChain/PropChain-FrontEnd/issues

> The repository does not currently ship a `CODE_OF_CONDUCT.md` or
> `.github/ISSUE_TEMPLATE/` — these are tracked as follow-up work.

### Additional Resources

- **[🔌 Backend API](https://github.com/MettaChain/PropChain-BackEnd)** - Server-side NestJS application

## 🛠️ Technology Stack

### Frontend Framework

- **⚛️ Framework**: Next.js 15 with App Router - Modern React framework
- **🎨 UI Library**: React 19 - Latest React with concurrent features
- **🎭 Styling**: Tailwind CSS 4 - Utility-first CSS framework
- **� Components**: Headless UI + custom components - Accessible UI primitives

### State Management & Data

- **🔄 State**: Zustand - Lightweight state management
- **🌐 Data Fetching**: TanStack Query (React Query) - Server state management
- **🔗 Web3**: ethers.js + wagmi - Modern Ethereum React hooks
- **📝 Forms**: React Hook Form + Zod - Type-safe form handling

### Development & Tooling

- **� Language**: TypeScript 5 - Type-safe JavaScript
- **🧪 Testing**: Jest + Testing Library + Playwright - Comprehensive testing
- **� Bundling**: Next.js built-in webpack - Optimized bundling
- **🔧 Linting**: ESLint + Prettier - Code quality and formatting
- **🐳 Containerization**: Docker - Consistent development environment

### UI/UX & Performance

- **🎨 Design**: Tailwind CSS + custom design system - Consistent styling
- **� Analytics**: Google Analytics + Vercel Analytics - User insights
- **� SEO**: Next.js SEO optimizations - Search engine friendly
- **⚡ Performance**: Next.js optimizations + lazy loading - Fast loading

---

## 📝 Logging

All application code MUST log through the **canonical logger** at
`@/utils/logger`:

```ts
import { logger } from "@/utils/logger";

logger.debug("…");
logger.info("…");
logger.warn("…");
logger.error("…", errorObject);
```

### Why a single import path?

- One canonical implementation owns redaction, correlation IDs, JSON output,
  environment-aware levels, and singleton config (`configureLogger`).
- The legacy `@/utils/structuredLogger` module is kept as a thin
  backwards-compat wrapper (re-exports + a domain-specific `StructuredLogger`
  class with batching/remote delivery). It is marked **`@deprecated`** and an
  ESLint `no-restricted-imports` rule blocks new imports outside the wrapper
  itself. New code MUST NOT import from it.
- Direct `console.*` calls are blocked by ESLint for everything except
  `src/utils/earlyErrorSuppression.ts`, which intentionally operates on the
  raw global `console` because it runs **before** `logger` is initialised to
  silence noisy browser-extension errors.

### Backwards compatibility

`@/utils/structuredLogger` re-exports `logger`, `createLogger`, `LogLevel`,
etc. from the canonical module so existing call sites continue to work
without changes. The wrapper itself (`StructuredLogger`, `logNetworkRequest`,
`logWeb3Activity`, `logTransaction`) is preserved for callers that rely on
its batching/remote-send semantics.

---

## 🔗 Contract ABI codegen

`wagmi.config.ts` generates typed contract hooks from the ABIs in
`src/config/abis` into `src/generated.ts`. That file is not committed, so
run codegen after installing dependencies (and again whenever an ABI
changes):

```bash
npm run contracts:generate
```

---

## 📊 Build stats plugin

`next.config.ts` includes a small `BuildStatsPlugin` that writes a JSON
snapshot of webpack output to `.next/build-stats.json` for local inspection.

To keep production builds lean and quiet, the plugin is gated by **two**
conditions:

| Condition              | Value                                         |
| ---------------------- | --------------------------------------------- |
| `process.env.ANALYZE`  | MUST be set to `'true'`                       |
| `process.env.NODE_ENV` | MUST NOT be `production`                      |
| Server-side build?     | Plugin is client-only — skipped on `isServer` |

In other words:

```bash
# Quiet (default for `next build` in production)
npm run build

# Opt-in to the JSON build-stats snapshot — local dev only
ANALYZE=true npm run dev    # or: ANALYZE=true next build
```

Production CI MUST NOT pass `ANALYZE=true`; if it does the plugin is still
disabled by the `NODE_ENV === 'production'` guard.

---

## 📦 Bundle size budgets

Budgets for key `.next/static/chunks` output are defined in
`.size-limit.json` (main bundle, framework bundle, total JS) and enforced
by [size-limit](https://github.com/ai/size-limit). Run after a production
build:

```bash
npm run build
npm run size
```

CI runs this as part of the `build` job, so a bundle that grows past a
budget fails the build.

---

## 📄 License

This repository does not currently ship a `LICENSE` file. The license decision
is tracked by the maintainers; until then the project's default copyright
reserves apply (see the [Contributing Guide](./CONTRIBUTING.md)).

## 🤝 Support & Community

### Get Help

- **🐛 Report Issues**: [GitHub Issues](https://github.com/MettaChain/PropChain-FrontEnd/issues)
- **📧 Email Support**: frontend@propchain.io
- **📖 Documentation**: [docs.propchain.io](https://docs.propchain.io)

### Contributing

We welcome contributions! Please read our [Contributing Guide](./CONTRIBUTING.md) to get started.

**Quick contribution steps:**

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

<div align="center">

**⭐ Star this repository if it helped you!**

Made with ❤️ by the PropChain Team

</div>

## 🛠️ Local Development Guardrails (Git Hooks)

To maximize code reliability and streamline PR review cycles, this project uses **Husky** to enforce local quality validation checks prior to remote integration.

### Active Git Hook Safeguards

- **Pre-Commit Hook:** Triggered automatically upon running `git commit`. Performs light syntax linting on modified files.
- **Pre-Push Hook:** Triggered automatically when executing `git push`. This gate forces an application-wide compile verification check (`tsc --noEmit`) and runs all matching unit tests. If compilation faults are surfaced or unit assertions fail, the push is safely aborted locally, keeping broken code off the remote origin branch.

### Bypassing in Emergencies

If you must explicitly push an intermediate draft up to a private backup branch without running validations, you can bypass Husky checks by appending the `--no-verify` flag:

```bash
git push origin feature/my-branch --no-verify
```

Alternatively, the pre-push hook itself honors a `SKIP_PREPUSH=1` env var:

```bash
SKIP_PREPUSH=1 git push origin feature/my-branch
