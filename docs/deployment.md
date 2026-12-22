# Deployment Guide

This guide covers production builds, environment configuration, and smoke checks for PropChain Frontend. The app is a Next.js App Router application built with Node.js 20 and npm (CI uses Node 20 and `npm ci`).

For the full variable list, see [`.env.example`](../.env.example) and [Frontend Documentation Improvements](./FRONTEND_DOCUMENTATION_IMPROVEMENTS.md#2-environment-variables-1585). For CI jobs, see [CI Pipeline](./CI_PIPELINE.md).

## 1. Prepare Production Environment Variables

Do not commit production secrets or `.env` files. Set variables in your hosting platform or inject them into the build and runtime environment.

Variables that start with `NEXT_PUBLIC_` are public: Next.js inlines them into the browser bundle at build time. Set them before `npm run build`, and never put secrets in them. Variables without that prefix are server-only and must be available at runtime.

### Required for production

| Variable | Requirement | Notes |
| --- | --- | --- |
| `AUTH_SECRET` | At least 32 characters | Signs auth-token cookies. Auth routes fail closed when it is missing or too short. |
| `CSRF_SECRET` | At least 1 character; use 32+ random characters | Signs CSRF tokens. CSRF token minting and checks fail closed when it is unset. |
| `NEXT_PUBLIC_APP_URL` | Valid absolute URL, including the trailing slash | Defaults to `http://localhost:3000/`. Set it to the public HTTPS origin, for example `https://app.example.com/`. |

Generate each secret separately:

```bash
openssl rand -hex 32
```

### Recommended for full functionality

| Variable | Purpose |
| --- | --- |
| `ETHEREUM_MAINNET_RPC_URL`, `POLYGON_MAINNET_RPC_URL`, `BSC_MAINNET_RPC_URL` | RPC endpoints for the enabled mainnets. Use provider URLs, not public rate-limited defaults, in production. |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Project ID from <https://cloud.walletconnect.com>. WalletConnect needs a real value. |
| `NEXT_PUBLIC_BATCH_PURCHASE_ADDRESS` | Deployed batch-purchase contract address (`0x` plus 40 hex characters). Checkout fails closed when it is unset or malformed. |
| `NEXT_PUBLIC_PROPERTY_API_URL` | Base URL for the property API. |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_DB` | Self-hosted Redis for the property cache and rate-limit storage. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis for distributed rate limiting. Without Redis or Upstash, rate limiting falls back to per-instance memory. |
| `ERROR_REPORTING_ENDPOINT`, `ERROR_REPORTING_API_KEY` | Destination and optional bearer token for error reports sent to `POST /api/errors`. |

### Production safety flags

Keep these values disabled unless you are debugging a non-production deployment:

```env
NEXT_PUBLIC_DEBUG_MODE=false
NEXT_PUBLIC_ENABLE_DEMOS=false
NEXT_PUBLIC_USE_MOCK_DATA=false
NEXT_PUBLIC_SKIP_AUTH=false
NEXT_PUBLIC_MOCK_WALLET=false
```

`NEXT_PUBLIC_ENABLE_DEMOS=false` makes demo routes such as `/error-test` and `/performance` return 404. `NEXT_PUBLIC_MOCK_WALLET` is ignored when `NODE_ENV=production`, but do not set it in production anyway.

Leave `CSP_ENFORCE` unset to enforce the nonce-based Content Security Policy in production. Set `"true"` to enforce it explicitly. Set `"false"` only to debug a CSP problem; the app logs a warning when enforcement is disabled. See [CSP](./csp.md).

### Example production values

```env
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://app.example.com/
AUTH_SECRET=replace-with-openssl-rand-hex-32
CSRF_SECRET=replace-with-a-different-openssl-rand-hex-32

ETHEREUM_MAINNET_RPC_URL=https://eth-mainnet.example.com/v3/YOUR_KEY
POLYGON_MAINNET_RPC_URL=https://polygon-mainnet.example.com/v3/YOUR_KEY
BSC_MAINNET_RPC_URL=https://bsc-mainnet.example.com/v3/YOUR_KEY
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-walletconnect-project-id
NEXT_PUBLIC_BATCH_PURCHASE_ADDRESS=0x0000000000000000000000000000000000000000

REDIS_HOST=redis.internal.example.com
REDIS_PORT=6379
REDIS_PASSWORD=replace-with-redis-password
REDIS_DB=0
```

Replace every placeholder before release.

### Validate the environment

`npm run validate:env` validates the current process environment against `src/config/env/schema.ts`. It does not read `.env.local` by itself, so load the variables into the shell first when validating locally:

```bash
set -a
source .env.production
set +a
npm run validate:env
```

The command exits with code `1` when the base schema fails. In production, missing recommended Web3 values produce warnings, while missing or invalid `AUTH_SECRET` and `CSRF_SECRET` fail the base schema.

## 2. Build for Production

Use the lockfile and Node 20, matching CI:

```bash
npm ci
# Load build-time variables, especially NEXT_PUBLIC_* values.
set -a
source .env.production
set +a
npm run build
```

`npm run build` runs `tsc --noEmit --incremental false` first, then `next build`. `next.config.ts` sets `output: "standalone"`.

Optional checks after a successful build:

```bash
npm run size          # size-limit budgets from .size-limit.json
npm run perf:budgets  # initial JS, Web3 vendor JS, and CSS budgets
```

See [Lazy Loading System](./lazy-loading-system.md) for bundle-splitting details.

### Build notes

- `NEXT_PUBLIC_*` values are fixed at build time. Rebuild after changing the public app URL, WalletConnect project ID, batch-purchase address, or public feature flags.
- Do not set `ANALYZE=true` for production CI. The build-stats plugin is disabled when `NODE_ENV=production`.
- `src/config/abis.ts` is the source for wagmi codegen. Run `npm run contracts:generate` when you need `src/generated.ts`; it is not committed.

## 3. Run the Production Server

The standalone output is written to `.next/standalone`. Next.js does not copy static files or `public/` into that folder automatically, so copy them before starting:

```bash
cp -R public .next/standalone/public
mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static

HOSTNAME=0.0.0.0 PORT=3000 NODE_ENV=production node .next/standalone/server.js
```

The server listens on port `3000` in this example. Set the same server-only environment variables (`AUTH_SECRET`, `CSRF_SECRET`, Redis settings, RPC URLs, and API endpoints) in the runtime environment. The server needs `AUTH_SECRET` and `CSRF_SECRET` at runtime; do not pass them as `NEXT_PUBLIC_*` values.

Use a reverse proxy or hosting platform to serve the app over HTTPS. The production CSP adds `upgrade-insecure-requests`, and auth/CSRF cookies are marked `secure` when `NODE_ENV=production`.

### Docker status

The repository currently ships a `Dockerfile` that copies and installs with `pnpm-lock.yaml`, but this repository commits only `package-lock.json` and uses npm. The Docker build will fail at the dependency stage until the Dockerfile is aligned with npm. Use the standalone Node steps above, or update the Dockerfile in a separate change before relying on it for deployment.

### Hosting platform configuration

For platforms that build from the repository, use:

- **Node version:** `20`
- **Install command:** `npm ci`
- **Build command:** `npm run build`
- **Start command:** `node .next/standalone/server.js` after copying `.next/static` and `public/` as shown above, or use the platform's native Next.js runtime if it supports `output: "standalone"`
- **Build-time variables:** all `NEXT_PUBLIC_*` values
- **Runtime variables:** server-only secrets, Redis, RPC, and API endpoints

## 4. Smoke Tests After Deployment

Run these checks against the deployed HTTPS URL. Replace `https://app.example.com` with your URL.

### HTTP and routing

```bash
# 1. The home page responds with success.
curl -fsS -o /dev/null -w '%{http_code}\n' https://app.example.com/
# Expected: 200

# 2. A public route renders.
curl -fsS -o /dev/null -w '%{http_code}\n' https://app.example.com/properties
# Expected: 200

# 3. Demo routes are disabled.
curl -s -o /dev/null -w '%{http_code}\n' https://app.example.com/error-test
# Expected: 404 when NEXT_PUBLIC_ENABLE_DEMOS=false
```

If the app sits behind auth or a WAF, run these checks from a network that can reach it and expect a redirect or `401` instead of `200` only where that protection is intentional.

### Security headers and CSRF

CSP is sent only for HTML requests whose `Accept` header includes `text/html`. Send that header explicitly:

```bash
# CSP header with a per-request nonce.
curl -sI -H 'Accept: text/html' https://app.example.com/ | grep -i '^content-security-policy:'

# Two requests should show different nonces.
curl -sI -H 'Accept: text/html' https://app.example.com/ | grep -oiE "nonce-[A-Za-z0-9+/=]+"
curl -sI -H 'Accept: text/html' https://app.example.com/ | grep -oiE "nonce-[A-Za-z0-9+/=]+"
```

Both values must be present and different. If the header is missing, confirm `CSP_ENFORCE` is not `"false"` and that the request is an HTML navigation.

The CSRF endpoint should return a token and set an `HttpOnly`, `Secure` session cookie in production:

```bash
curl -fsS -c /tmp/propchain-cookies.txt https://app.example.com/api/security/csrf
# Expected JSON: {"csrfToken":"..."}
```

### Browser checks

1. Open the home page and `/properties` in a browser with DevTools open.
2. Confirm there are no failed static asset requests or console errors.
3. Connect a wallet on one of the enabled mainnets. Confirm the selected chain ID is `1` (Ethereum), `137` (Polygon), or `56` (BSC). Other networks should show an unsupported-network message.
4. Submit a non-destructive read action such as loading property listings or a portfolio view.
5. Review the browser console for CSP violations. Fix the policy or configuration before release rather than adding broad unsafe directives.

### Automated checks before release

Run the unit and browser checks locally or in CI before deploying:

```bash
npm ci
npm run lint
npm run typecheck
npm run test:ci
npx playwright install --with-deps chromium
npm run test:e2e
```

The Playwright config starts its own dev server on `http://localhost:3000` unless `SKIP_WEBSERVER` is set. Use the post-deployment checks above against the deployed build.

## 5. Rollback

Keep the previous build artifact and environment configuration. If a smoke check fails:

1. Stop routing traffic to the new deployment.
2. Deploy the previous known-good artifact or re-run the build from the previous commit.
3. Re-run the HTTP, CSP, CSRF, and browser smoke checks before restoring traffic.

If the previous release used different `NEXT_PUBLIC_*` values, rebuild the previous commit with those values instead of only swapping server secrets.
