# 0004. Self-hosted Atkinson Hyperlegible

Date: 2026-12-01 · Status: superseded by ADR 0022

## Context
The prototype loads Atkinson Hyperlegible from Google Fonts. A strict CSP (`font-src 'self'`, `style-src 'self'`) blocks that, it leaks the user's IP address to a third party, and it does not work offline.

## Decision
Add `@fontsource/atkinson-hyperlegible` (exact pin, SIL Open Font License). `src/main.tsx` imports only the Latin 400 and 700 subsets; Vite bundles and hashes the font files, and the service worker precaches the `woff2` files.

## Consequences
No third-party origins at runtime. The font package is a build-time asset only (no JavaScript).
