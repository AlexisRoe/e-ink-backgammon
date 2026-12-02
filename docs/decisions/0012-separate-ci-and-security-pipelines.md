# 0012. Separate CI and security pipelines

Date: 2026-12-02 · Status: accepted · Amends ADR 0002 (PR workflow)

## Context
One `PR` workflow ran lint, typecheck, tests, build, the npm audit, dependency review and gitleaks in a single job list. A failure only showed "PR" as red, the checks ran only on pull requests, and nothing re-checked `main` when a new advisory was published without a code change. The workflow files themselves were not audited.

## Decision
Each concern gets its own workflow, so every check is a separate status on the pull request and can be required on its own:

| Workflow | Jobs | Runs on |
| --- | --- | --- |
| `lint.yml` (Lint) | Biome, TypeScript | PRs, pushes to `main` |
| `test.yml` (Test) | Vitest with coverage thresholds | PRs, pushes to `main` |
| `build.yml` (Build) | Production build | PRs, pushes to `main` |
| `security.yml` (Security) | Dependency review (PRs only, fails on high), `npm audit` + `npm audit signatures`, gitleaks secret scan of the full history, zizmor audit of the GitHub Actions workflows | PRs, pushes to `main`, weekly, manual |
| `codeql.yml` (CodeQL) | Static analysis of JavaScript/TypeScript | PRs, pushes to `main`, weekly |

- zizmor is pinned to an exact version and fails the job on any finding; intended exceptions are suppressed inline with a reason.
- Dependabot waits 7 days before proposing a new release (`cooldown`), so a compromised version is usually withdrawn before it reaches a PR.
- `.github/CODEOWNERS` assigns every file to the maintainer.
- GitHub secret scanning with push protection stays on as a second line behind gitleaks.

## Consequences
Five workflows install dependencies separately, which costs a few extra CI minutes; the npm cache keeps this short. A failing check names its concern directly. The weekly Security run reports new advisories and leaked secrets on `main` without waiting for a pull request. Required status checks in the `main` ruleset can now pick individual jobs.
