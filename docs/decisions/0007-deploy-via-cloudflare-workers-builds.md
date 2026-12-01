# 0007. Deploy via Cloudflare Workers Builds

Date: 2026-12-01 · Status: accepted

## Context
The app is a set of static files and needs security headers (CSP, HSTS and others) that the hosting applies.

## Decision
- Cloudflare Workers Builds, Cloudflare's Git integration, builds and deploys every push to `main` (build command `npm ci && npm run build`, deploy command `npx wrangler deploy`, `NODE_VERSION` from `.nvmrc`). `wrangler.jsonc` serves `dist` as static assets with SPA fallback.
- `public/_headers` sets the CSP (`default-src 'self'`, no inline scripts, no `eval`, Trusted Types), `Permissions-Policy`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options`, `Cross-Origin-Opener-Policy`, HSTS, and `no-cache` for `sw.js` and `index.html`.
- No Cloudflare credentials in GitHub; GitHub Actions do not deploy.
- The build info shown in Settings takes the commit from `WORKERS_CI_COMMIT_SHA` on Cloudflare and from `git rev-parse HEAD` locally.

## Consequences
The quality gate is the PR workflow. Pushing directly to `main` deploys whatever builds.
