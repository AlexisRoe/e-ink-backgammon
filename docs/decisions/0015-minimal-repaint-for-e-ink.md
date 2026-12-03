# 0015. Minimal repaint for e-ink

Date: 2026-12-03 · Status: accepted

## Context
On an e-ink tablet (Android, Chrome/WebView), every DOM change becomes a screen region the controller refreshes, and refreshes flash. The app re-rendered the whole board and both player rails on every store change and every frame of the dice animation. Several things changed on screen without need: the boxed source numbers disappeared on every tap that selected a checker and came back after the move; the rail buttons turned dashed and faded during each roll animation; and the rail content moved whenever dice appeared or disappeared.

## Decision
Each action changes only the DOM nodes that show something new.
- **Memoised board layers:** the board SVG consists of `BoardBase` (frame, points, numbers, source boxes), `LastMovesLayer`, `CheckersLayer` (checkers, trays, cube) and `SelectionLayer` (selection ring, target markers). Each layer compares its inputs by content (`samePosition`, `sameKeys`, `sameMoves`), because the store clones the game on every action. A point number keeps its `<text>` node; only the box behind it is added or removed.
- **Memoised rails:** `PlayerPanel` receives the precomputed `panelView`/`panelDice` and compares them by content, so the other player's rail is never re-rendered. `App` passes stable callbacks (`useStableCallback`) and reads the game store through a selector.
- **Source numbers stay boxed while a checker is selected.** They change only when the set of movable checkers changes, which is after a move.
- **No transient styling:** during the roll animation the rail buttons stay visually unchanged (`aria-disabled`); taps are ignored by `onPanelAction` and by the animation itself.
- **Stable layout:** the dice area of a rail has a fixed size, and the board wrapper and rails use CSS containment (`contain`), so a change in one region does not invalidate another.
- `src/app/repaint.test.tsx` records DOM mutations per action and guards these rules.
- The point numbers still follow the player to move (ADR 0011 unchanged). This repaints all numbers at each change of turn, which is accepted.

## Consequences
Selecting a checker repaints only the selection ring, the target markers and the outlined points. A move repaints the affected stacks and markers. A roll repaints only the active player's dice. New board elements must go into the layer whose inputs they depend on, and must not change the DOM without a visible reason.
