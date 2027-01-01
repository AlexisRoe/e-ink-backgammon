# 0021. Node 26 and TypeScript 7

Date: 2027-01-01 · Status: accepted

## Context
The project ran on Node 24 and TypeScript 6. Node 26 is the current LTS line, and TypeScript 7 is the current major version. Dependabot offered TypeScript, `@types/node` and the minor and patch updates in three separate pull requests.

## Decision
- Node 26.15.1 in `.nvmrc`, `engines.node` `>=26.15.1`, and `@types/node` on the same major version.
- TypeScript 7.1.2. It is only used for `tsc --noEmit`; Vite compiles the code and Biome lints it, so no other tool depends on the TypeScript version. `tsconfig.json` stays unchanged.
- All updates in one pull request, which replaces the Dependabot ones.
- Versions younger than the seven-day Dependabot cooldown wait for the next round: `@fontsource/atkinson-hyperlegible` 6.0.1 and Vite 8.4.6.

## Consequences
`engine-strict=true` makes `npm ci` fail on an older Node version, locally (run `nvm use`) as well as in Cloudflare Workers Builds. The build there has to use the version from `.nvmrc` (ADR 0007).
