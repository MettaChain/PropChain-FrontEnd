# Content Security Policy (CSP)

## Overview

PropChain enforces a strict, nonce-based Content Security Policy through
`src/middleware.ts`. `next.config.ts` intentionally does **not** set a static
`Content-Security-Policy` header, so the middleware is the single source of
truth and the policy cannot drift between two places.

## Current Policy (production)

The middleware builds these directives in `buildCspHeader()`:

- `default-src 'self'` - same-origin resources by default
- `script-src 'self' 'nonce-<random>'` - same-origin scripts and Next.js
  scripts tagged with the per-request nonce
- `style-src 'self' 'unsafe-inline'` - styles from self; inline allowed
- `img-src 'self' data: blob: https:` - images from self, data/blob URIs and
  HTTPS (property photos, IPFS gateways, wallet icons)
- `font-src 'self' data: https:` - fonts from self, data and HTTPS
- `connect-src 'self' https: wss:` - API and WebSocket connections over HTTPS
  and secure WebSockets (RPC, wallet providers, indexers)
- `media-src 'self' data: blob: https:` - audio/video assets
- `object-src 'none'` - no plugins or embedded objects
- `base-uri 'self'` - no injected `<base>` tags to external origins
- `form-action 'self'` - forms only submit to the same origin
- `frame-ancestors 'none'` - the app cannot be framed (clickjacking defense)
- `worker-src 'self' blob:` - service workers and blob workers
- `manifest-src 'self'` - web app manifest from self
- `report-uri /api/csp-report` - deprecated report endpoint for older browsers
- `report-to csp-endpoint` - Reporting API endpoint
- `upgrade-insecure-requests` - production only; rewrites HTTP subresources to
  HTTPS

In development, `script-src` adds `'unsafe-eval'` for hot reload and
`connect-src` allows `http:`/`ws:` for local dev servers. These relaxations
are never added in production.

## Environment Control: `CSP_ENFORCE`

| `CSP_ENFORCE` | Environment | Header | Behaviour |
|---|---|---|---|
| `"true"` | Any | `Content-Security-Policy` | Violations are blocked |
| `"false"` | Any | None | CSP disabled; logs a warning outside development |
| unset / empty | production, staging | `Content-Security-Policy` | Secure default: enforced |
| unset / empty | development | None | Dev convenience |

An explicit `"false"` in production logs a warning at boot and during
`npm run validate:env`.

## Tradeoffs and Review Notes

- **Nonce-based scripts vs. static cache:** Next.js reads the `x-nonce`
  request header to tag its scripts. The response must not be cached as a
  static HTML document, because each request gets a new nonce. The caching
  rules in `next.config.ts` only send `Cache-Control` for static assets and
  API routes; HTML responses stay uncached.
- **`style-src 'unsafe-inline'`:** Tailwind CSS, Radix UI and wallet modal
  libraries inject inline style attributes. Removing this source would break
  them; the alternative is a style nonce/hash pipeline, which is not
  currently supported by these libraries. Script execution remains
  nonce-restricted, so this does not enable script XSS.
- **`connect-src https: wss:`:** Wallet SDKs (WalletConnect, MetaMask,
  Coinbase, Safe) connect to many RPC and relay endpoints that change at
  runtime. Whitelisting every host would break wallet integrations. The
  tradeoff is that data exfiltration via fetch/WebSocket to an arbitrary HTTPS
  host is possible if an XSS bug exists; nonce hardening and no
  `unsafe-inline` scripts are the primary control.
- **`img-src https:`:** Property images can come from user-supplied or
  third-party HTTPS hosts, including IPFS gateways. This is limited to images
  and does not allow script execution.
- **`frame-ancestors 'none'`:** The app must not be embedded in an iframe.
  If a partner embed is needed later, allow-list the specific parent origins
  instead of relaxing to `*`.
- **Reporting:** Violations post to `/api/csp-report`. Review reported
  violations before adding any new source to the policy. Do not add
  `'unsafe-inline'` or `'unsafe-eval'` to `script-src` in production.

## Reporting Endpoint

CSP violations are sent to `POST /api/csp-report`. The handler validates the
payload and logs violations. `Reporting-Endpoints: csp-endpoint="/api/csp-report"`
is sent alongside the policy.

## Exclusions

CSP is not applied to:

- `/api/*` - API routes (JSON, no HTML documents)
- `/sw.js` - service worker script
- Requests whose `Accept` header does not include `text/html`
- Static assets matched out of the middleware config: `/_next/static/*`,
  `/_next/image/*`, `/favicon.ico`, `/public/*`

## Verification

### Automated

```bash
# Middleware unit tests cover CSP header generation and nonce uniqueness
npx jest src/middleware.test.ts
```

End-to-end coverage lives in `tests/e2e/csp.spec.ts`.

### Manual

After deploying, verify the header in production mode:

```bash
# 1. Enforcing header present:
curl -sI https://your-domain.example.com/ | grep -i content-security-policy

# 2. Nonce is unique per request:
curl -sI https://your-domain.example.com/ | grep -oiP "nonce-\K[A-Za-z0-9+/=]+"
curl -sI https://your-domain.example.com/ | grep -oiP "nonce-\K[A-Za-z0-9+/=]+"
# Different values = per-request nonce works.

# 3. Excluded paths have no CSP header:
curl -sI https://your-domain.example.com/api/health | grep -i content-security-policy
# No output expected.
```

If the header is missing, check that `CSP_ENFORCE` is not `"false"` and that
the request is an HTML navigation to a path covered by the middleware matcher.

## How to Extend the Policy

1. Edit `buildCspHeader()` in `src/middleware.ts`.
2. Keep changes as narrow as possible (specific host or scheme, not `*`).
3. Update the "Current Policy" section of this document.
4. Test with `CSP_ENFORCE=true` locally and check the browser console and
   `/api/csp-report` for violations.
5. Confirm no regression in wallet connection flows.
