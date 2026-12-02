# Security Policy

## Reporting a vulnerability

Please report vulnerabilities privately via GitHub Security Advisories on this repository. Do not open public issues for security problems.

## Threat model summary

- All data stays on the device. The app makes no network requests besides loading its own static assets and checking for a new version of itself.
- Persisted data (game, history, settings) is treated as untrusted and validated on load (ADR 0005).
- A strict Content-Security-Policy (`public/_headers`) blocks third-party origins, inline scripts and `eval`, and requires Trusted Types. The only Trusted Types policy accepts just the service worker URL (ADR 0003).
- The font is self-hosted; there are no CDNs or analytics (ADR 0004).
- Dependencies are pinned, installed with `npm ci` and `ignore-scripts=true`, and audited in CI. Dependabot proposes updates weekly, after a 7-day cooldown (ADR 0002).

## Automated checks

GitHub Actions are pinned to commit SHAs, run with read-only permissions and never persist checkout credentials. Each concern has its own workflow (ADR 0012):

| Workflow | What it checks | When |
| --- | --- | --- |
| Security | Dependency review of new dependencies (fails on high severity), `npm audit` (high) and npm signature verification, gitleaks secret scan of the full git history, zizmor audit of the workflow files | Pull requests, pushes to `main`, weekly, manually |
| CodeQL | Static analysis of the JavaScript/TypeScript code | Pull requests, pushes to `main`, weekly |
| Lint | Biome and the TypeScript type check | Pull requests, pushes to `main` |
| Test | Vitest with coverage thresholds | Pull requests, pushes to `main` |
| Build | Production build | Pull requests, pushes to `main` |

GitHub secret scanning with push protection is enabled as well. `.github/CODEOWNERS` assigns every file to the maintainer.
