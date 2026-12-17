# Continuous Integration (CI) Pipeline

This document describes the CI workflow defined in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml), including the gates it enforces, the commands it runs, and how each job maps to the repository's CI issues.

## Triggers and Concurrency

- **Events:** `push` to `main` and every `pull_request` targeting `main`.
- **Concurrency:** Runs are grouped by `ci-${{ github.ref }}` with `cancel-in-progress: true`, so a new push to a branch cancels any superseded workflow run for that same ref.

## Job Overview

| Job | Issue | Purpose | Blocking |
| --- | --- | --- | --- |
| `lint-and-typecheck` | #1604 | Lint, package.json ordering, TypeScript typecheck | Yes |
| `test` | #1604 | Jest unit tests with coverage and a Redis service | Yes |
| `cypress-component` | #1606 | Cypress component tests | Yes |
| `build` | #1605 | Production `next build` regression check | Yes |
| `e2e` | #1607 | Playwright end-to-end smoke, accessibility, and advisory visual regression tests | Yes (visual regression is advisory) |
| `storybook` | — | Storybook build and story a11y tests | Yes |

Dependency graph:

```text
lint-and-typecheck ─┐
                    ├─► build ─► e2e
test ───────────────┘

cypress-component (independent)
storybook         (independent)
```

## Jobs

### `lint-and-typecheck` (#1604)

Runs on `ubuntu-latest` with Node.js 20.

1. Checks out the repository and installs dependencies with `npm ci`.
2. `npm run lint` — runs `eslint . --max-warnings=0` (zero warnings allowed) and `node scripts/sort-package-json.mjs` to verify `package.json` key ordering.
3. `npm run typecheck` — runs `tsc --noEmit --incremental false`.

### `test` (#1604)

Runs on `ubuntu-latest` with Node.js 20 and a `redis:7-alpine` service container published on port `6379`.

1. Checks out the repository and installs dependencies with `npm ci`.
2. **Wait for Redis** — probes the Redis container with `redis-cli ping` (up to 30 attempts, 2s apart) using a deterministic container lookup, rather than matching on runner image ancestry.
3. Runs `npm run test:ci -- --coverageReporters=json-summary --coverageReporters=text-summary` with `REDIS_HOST=localhost` and `REDIS_PORT=6379`. `test:ci` maps to `jest --coverage --watchAll=false --ci`.
4. Publishes a coverage summary to the GitHub Actions job summary via `npm run coverage:summary` (always runs, even on failure).
5. Uploads the `coverage/` directory as the `coverage` artifact (retained for 14 days).

### `cypress-component` (#1606)

Runs on `ubuntu-latest` with Node.js 20.

1. Checks out the repository and installs dependencies with `npm ci`.
2. Runs `npm run test:cy:component` (`cypress run --component`).

Cypress component specs are discovered from `cypress/component/**/*.cy.{js,jsx,ts,tsx}` using the `cypress.config.ts` component dev server (`next` framework, `webpack` bundler).

### `build` (#1605)

Runs on `ubuntu-latest` with Node.js 20 after `lint-and-typecheck` and `test` succeed.

1. Checks out the repository and installs dependencies with `npm ci`.
2. Runs `npx next build` to catch production build regressions (missing imports, invalid server/client boundaries, type errors in the build pipeline, etc.).

### `e2e` (#1607)

Runs on `ubuntu-latest` with Node.js 20 after `build` succeeds.

1. Checks out the repository and installs dependencies with `npm ci`.
2. Installs Chromium and its system dependencies with `npx playwright install --with-deps chromium`.
3. Builds the app with `npx next build`.
4. Runs `npx playwright test` across `tests/e2e/` (including `accessibility.spec.ts` axe checks). Playwright starts the dev server automatically via `webServer` unless `SKIP_WEBSERVER` is set; on CI it retries twice with a single worker.
5. Runs `npx playwright test --config=playwright.visual.config.ts` as **advisory** (`continue-on-error: true`) until baseline screenshots are committed.
6. Always uploads artifacts (retained for 14 days):
   - `playwright-report/` as `playwright-report`
   - `test-results/` (traces, screenshots, videos, JSON/JUnit reporter output) as `playwright-test-results`

### `storybook`

Runs on `ubuntu-latest` with Node.js 20.

1. Installs dependencies and Playwright Chromium.
2. Builds Storybook with `npm run build-storybook`.
3. Runs story tests and the a11y addon with `npm run test:storybook` (`vitest run`).

## Running the Gates Locally

```bash
npm ci

# #1604 — lint, typecheck, unit tests
npm run lint
npm run typecheck
npm test

# #1605 — production build
npm run build

# #1606 — Cypress component tests
npm run test:cy:component

# #1607 — Playwright e2e smoke suite
npx playwright install --with-deps chromium
npm run test:e2e
```

> The Jest suite expects Redis on `localhost:6379`. You can start one with `docker run -p 6379:6379 redis:7-alpine`.

## Acceptance Criteria Mapping

- **#1604 — CI: run lint, typecheck, and unit tests:** `lint-and-typecheck` runs `npm run lint` and `npm run typecheck`; `test` runs `npm test` in CI mode with coverage and Redis.
- **#1605 — CI: run production build:** `build` runs `npx next build` after lint and unit tests pass.
- **#1606 — CI: run Cypress component tests:** `cypress-component` runs `npm run test:cy:component` on every push and PR.
- **#1607 — CI: add Playwright/e2e smoke job:** `e2e` installs Playwright Chromium, builds the app, runs `npx playwright test` (smoke and accessibility), and uploads reports and failed-test artifacts.

## Maintenance Notes

- All jobs pin `actions/checkout`, `actions/setup-node`, and `actions/upload-artifact` to `@v7`.
- Coverage, Playwright reports, and Playwright test results are uploaded as artifacts rather than committed to the repository.
- Visual regression tests are advisory until baseline screenshots are added under the visual Playwright config; remove `continue-on-error: true` once baselines are stable.
