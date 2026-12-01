# Security Policy

## Reporting a vulnerability

Please report vulnerabilities privately via GitHub Security Advisories on this repository. Do not open public issues for security problems.

## Threat model summary

- All data stays on the device. The app makes no network requests besides loading its own static assets and checking for a new version of itself.
- Persisted data (game, history, settings) is treated as untrusted and validated on load (ADR 0005).
- A strict Content-Security-Policy (`public/_headers`) blocks third-party origins, inline scripts and `eval`, and requires Trusted Types. The only Trusted Types policy accepts just the service worker URL (ADR 0003).
- The font is self-hosted; there are no CDNs or analytics (ADR 0004).
- Dependencies are pinned, installed with `npm ci` and `ignore-scripts=true`, and audited in CI; GitHub Actions are pinned to SHAs; CodeQL, dependency review and gitleaks run on pull requests (ADR 0002).
