# 0016. Logic in hooks and utils, components only render

Date: 2026-12-03 · Status: accepted

## Context
Reviewers found the code hard to follow: `App` held the whole game-screen logic (dice rolls, board taps, route choice, dialogs), `Board` measured itself and derived its highlights, layer components mixed positional maths into JSX, and many names were single letters.

## Decision
- **Components render.** They hold at most local UI state (for example the settings form). Behaviour lives in hooks (`useGameController`, `useBoardLayout`) and calculations in pure `*.utils.ts` functions (`boardHighlights`, `targetCentre`, `panelView`, `gameEndText`, …), which are unit-tested.
- **Descriptive names** for every variable, parameter and function. Loop counters (`i`, `j`, `k`) and coordinates (`x`, `y`) are the only short names. Persisted field names (`Game.pos`, `Game.last`, `Position.pts/bar/off`, history and settings keys) stay unchanged, so stored games still load; they are documented instead.
- **JSDoc** on every type, interface field, constant and function, stating its purpose.
- Snapshot tests of the board layers (`board-layers.test.tsx`) guard the SVG output during refactorings.

## Consequences
`App` is a layout plus a dialog switch. New features add logic to a hook or util first and keep components thin. Renaming a persisted field needs a storage migration and is out of scope for refactorings.
