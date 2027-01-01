# 0001. React, TypeScript, Vite and zustand without a UI library

Date: 2026-12-01 · Status: accepted

## Context
The game exists as a single-file HTML prototype (vanilla JS, SVG strings assigned via `innerHTML`). It has to become a maintainable, tested, installable app. The sister project (IT-Grundschutz seminar) uses React + TypeScript (strict) + Vite + vite-plugin-pwa + zustand together with `e-ink-ui-lib`.

## Decision
- Same toolchain as the sister project: React 19, TypeScript strict (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Vite, vite-plugin-pwa, zustand, Biome, Vitest with Testing Library.
- **No UI library** (superseded by ADR 0022)**.** The prototype's look (paper/ink tokens, printed board) is reproduced with plain CSS in `src/styles/app.css`; the board, dice and icons are SVG rendered through JSX.
- No `innerHTML` anywhere: everything goes through React, which also keeps the Trusted Types CSP (ADR 0003) satisfied.

## Consequences
One small CSS file to maintain instead of a dependency. The app shares tooling, scripts and CI with the sister project.
