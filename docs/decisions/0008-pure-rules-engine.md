# 0008. Pure rules engine ported from the prototype

Date: 2026-12-01 · Status: accepted

## Context
The prototype's rules (between `//ENGINE START` and `//ENGINE END`) are correct and were tested by hand. They mix with UI globals for turn handling.

## Decision
- `src/engine/` holds the rules as pure, typed functions with no React or storage: position helpers, `singleMoves`, `applyMove`, `allSequences` (as many dice as possible; the higher die when only one can be played), `resultLevel`, and the turn helpers (`sources`, `targetsFor` with combined stops, `routeGroups`, `canDouble`, `scoreResult` incl. Jacoby).
- `src/stores/game.store.ts` holds the turn flow of the prototype (opening roll, automatic turn end, double/take/drop, resign, finish, history recording). Dice values are passed in, so the flow is deterministic in tests; the UI rolls them and plays the animation first.

## Consequences
The rules are covered by unit tests independent of the UI. Behaviour changes to the rules show up as failing engine tests.
