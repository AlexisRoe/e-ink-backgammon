# CLAUDE.md

Guidance for Claude Code in this repository.

## Purpose
Offline-first PWA: backgammon for two players on one e-ink tablet. The design source is the single-file prototype `prototype/E-ink Backgammon.html` (git-ignored, like the icon sources in `logos/`). UI texts are English.

## Commands
- `npm run dev` / `npm run build` / `npm run preview`
- `npm test` / `npm run test:watch` / `npm run coverage`; single file: `npx vitest run path/to/file.test.ts`
- `npm run typecheck`, `npm run lint`, `npm run lint:fix`, `npm run format`
- `npm run security` — npm audit + signature check
- `npm run screenshots` — README screenshots from a running `npm run preview` (needs Chrome, ADR 0010)
- `npm run check` — lint + typecheck + tests with coverage + build. Run before considering any change done.
Use `npm ci` to install. Node version: `.nvmrc` (`nvm use`).

## Architecture
- React + TypeScript (strict) + Vite + vite-plugin-pwa + zustand (ADR 0001).
- `src/engine/` pure rules (ADR 0008); `src/stores/` game, history, settings with validated localStorage persistence (`src/storage/`, ADR 0005); `src/features/` board, panel, dice, dialogs; `src/app/` composition.
- Tunables in `src/config/*.config.ts`, fixed value sets in `*.constants.ts`.
- No magic numbers or strings: name them as constants with JSDoc, at the top of the file or in a `*.constants.ts` when shared (game rules in `src/engine/backgammon.constants.ts`, theme colours in `src/styles/theme.constants.ts`). SVG path data, `viewBox` and similar attributes, and UI text, stay inline.
- Components only render (plus local UI state); behaviour lives in hooks, calculations in pure `*.utils.ts` (ADR 0016). Descriptive names only; `i/j/k` and `x/y` excepted; persisted field names never change without a migration.
- Updates install automatically without a prompt (ADR 0003); keep every game state change persisted so a reload loses nothing.

## UI rules
- Use `e-ink-ui-lib` components for everything except the board, dice and checker chips (ADR 0022). Its styles are imported per component and adjusted in `src/styles/ui-lib.css`; never import its full `style.css`. It is permanently exempt from the seven-day dependency cooldown.
- Own layout in plain CSS in `src/styles/app.css` using the theme tokens `--paper`, `--ink`, `--mid`, `--soft`, `--veil`; light is the default theme (ADR 0006).
- SVG only through JSX; never `innerHTML` or `dangerouslySetInnerHTML`.
- No CSS transitions or fades (e-ink); animations are hard-cut frames.
- Checker colours are fixed (White white, Black black) in both themes.

## File naming
Suffix states the purpose: `*.component.tsx`, `*.hook.ts`, `*.store.ts`, `*.utils.ts`, `*.constants.ts`, `*.config.ts`, `*.types.ts`, tests `*.test.ts(x)` co-located. Lowercase, dash-separated.

## Documentation
- JSDoc on every exported symbol (purpose, not internals). Comments only when necessary.
- Blank line before and after every control structure (`if`, `for`, `while`, `switch`, `try`) and before `return`, unless it is the first or last statement of its block. Returned JSX is exempt.
- Every architectural or tooling decision gets an ADR in `docs/decisions/NNNN-title.md`.
- User-visible changes go into `CHANGELOG.md` (Keep a Changelog, SemVer); bump `package.json` version on release, write `docs/releases/vX.Y.Z.md` (used as GitHub release notes) and tag `vX.Y.Z`.

## Security
- Keep `public/_headers` CSP strict; no third-party origins, no `eval`.
- Pin exact dependency versions; justify new ones in an ADR. Pin GitHub Actions to SHAs.
- Never commit secrets.

## Git
- Feature branches and pull requests into `main`. Every push to `main` is deployed by Cloudflare Workers Builds (ADR 0007).
