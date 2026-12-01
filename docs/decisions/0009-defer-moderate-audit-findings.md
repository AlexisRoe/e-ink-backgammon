# 0009. Moderate npm audit findings in the PWA build tooling are deferred

Date: 2026-12-01 · Status: accepted

## Context
`npm audit` reports moderate findings, all in the build-time chain `vite-plugin-pwa` → `workbox-build` → `glob` / `minimatch` (GHSA-3g3m-2fjr-6pw4, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). The only fix npm offers is `npm audit fix --force`, a breaking downgrade of `vite-plugin-pwa`.

## Decision
Not fixed for now; no downgrade and no `overrides`. The packages run only during `npm run build` on globs from our own config and are not part of the app users load. `npm run security` uses `--audit-level=high`.

## Consequences
Revisit when `vite-plugin-pwa` or `workbox-build` ship fixed versions or a finding is raised to high.
