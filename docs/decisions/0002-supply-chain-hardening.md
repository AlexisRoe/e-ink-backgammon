# 0002. Supply-chain hardening of the development setup

Date: 2026-12-01 · Status: accepted

## Context
Install-time scripts and floating versions are the most common supply-chain attack vectors for npm projects; CI actions referenced by tag can be moved.

## Decision
- `.npmrc`: `ignore-scripts=true`, `save-exact=true`, `engine-strict=true`, `audit=true`. Installs use `npm ci`. Node version pinned in `.nvmrc`.
- Every dependency is pinned to an exact version; new dependencies need a justification in an ADR.
- GitHub Actions are pinned to commit SHAs; workflows run with `permissions: contents: read` and `persist-credentials: false`.
- PR workflow (split into separate Lint, Test, Build and Security workflows by ADR 0012): lint, typecheck, tests with coverage thresholds, build, `npm audit --audit-level=high` and `npm audit signatures`, dependency review (fails on high) and gitleaks secret scanning. CodeQL runs on PRs, on `main` and weekly. Dependabot groups weekly npm and Actions updates after a seven-day cooldown, from which only `e-ink-ui-lib` is exempt (ADR 0022).

## Consequences
No dependency currently needs a lifecycle script. If one ever does, document the exception in a new ADR.
