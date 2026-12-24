# Dependency Update Review Checklist

Use this checklist for every Dependabot pull request (npm and GitHub Actions).

## Before merge

- [ ] Read the release notes / changelog for breaking changes.
- [ ] Confirm the PR changes only `package.json` and `package-lock.json`
      (or `.github/workflows/*` for Actions bumps).
- [ ] Check whether the update is a major bump. Major bumps need a manual smoke
      test of the affected feature.
- [ ] For Web3 packages (`wagmi`, `viem`, `ethers`, WalletConnect, Safe), test
      wallet connect, network switch and a transaction flow manually.
- [ ] For `next`, `react`, `react-dom` and `typescript`, check the build output
      and bundle size budget.

## Required checks

Run these locally or confirm they passed in CI:

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] `npm audit --omit=dev`
- [ ] `npm run perf:budgets` when the update touches runtime packages

## Security review

- [ ] No new install scripts from unknown packages.
- [ ] No unexpected transitive dependency changes in `package-lock.json`.
- [ ] No package switched to an unmaintained fork or changed registry.
- [ ] If a security advisory triggered the update, confirm the vulnerable
      version is removed from the lockfile.

## Scheduled audit triage

The `Dependency security audit` workflow runs every Monday and can also be
started manually. When it fails, download the `npm-audit-report` artifact and
review each finding's severity, affected package path, and available fix.
Create or update an issue to track findings that need a code or dependency
change, prioritize critical/high findings, and link the issue in the workflow
run or pull request. Close the issue only after the lockfile no longer contains
the vulnerable version and the audit passes.

## Merge policy

- Grouped patch/minor updates: squash merge after CI is green.
- Major updates: keep as a separate PR, link the smoke test notes in the PR
  description, and request a second review.
- Do not merge while required checks are failing or pending.
