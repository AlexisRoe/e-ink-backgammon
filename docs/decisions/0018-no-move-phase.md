# 0018. No-move phase keeps the roll on screen

Date: 2026-12-12 · Status: accepted

## Context
When a roll had no legal move, the store passed the turn in the same action that applied the roll. The dice disappeared at once, and an e-ink display often did not even show them, so the player could not see what was rolled (issue #17).

## Decision
- A roll without legal moves enters a new game phase, `nomove`. The dice stay in the roller's rail, which shows "No move possible · N" and a "Hand over" button.
- `handOver` in the game store ends the turn and leaves the usual "rolled X-Y: no move" note for the opponent.
- `useNoMoveCountdown` counts down three seconds (one-second hard-cut steps) and then calls `handOver`. Tapping "Hand over" ends the turn earlier.
- The phase is persisted like every other phase; the storage guard accepts `nomove` with dice. A reload keeps the dice on screen and starts the countdown again. Saved games from older versions never contain the phase, so no migration is needed.

## Consequences
Only the roller's message text changes each second, so the countdown repaints one small region (ADR 0015). A saved game in `nomove` cannot be read by an older app version, which then starts a new game; updates install automatically (ADR 0003), so this window is short.

## Update (2026-12-25, issue #36)
The waiting time is a setting, `noMoveSeconds`: 0, 1, 2 or 3 seconds, default 3. With 0 the hook hands over in a layout effect, before the browser paints, so the panel never appears and there is no extra refresh. The game still passes through `nomove`, which keeps one code path for rolling and for reloading a saved game. A running countdown keeps its length when the setting changes.
