# 0018. No-move phase keeps the roll on screen

Date: 2026-12-12 · Status: accepted

## Context
When a roll had no legal move, the store passed the turn in the same action that applied the roll. The dice disappeared at once, and an e-ink display often did not even show them, so the player could not see what was rolled (issue #17).

## Decision
- A roll without legal moves enters a new game phase, `nomove`. The dice stay in the roller's rail, which shows "No move possible · N" and a "Hand over" button.
- `handOver` in the game store ends the turn and leaves the usual "rolled X-Y: no move" note for the opponent.
- `useNoMoveCountdown` counts down `NO_MOVE_COUNTDOWN_S` seconds (one-second hard-cut steps) and then calls `handOver`. Tapping "Hand over" ends the turn earlier.
- The phase is persisted like every other phase; the storage guard accepts `nomove` with dice. A reload keeps the dice on screen and starts the countdown again. Saved games from older versions never contain the phase, so no migration is needed.

## Consequences
Only the roller's message text changes each second, so the countdown repaints one small region (ADR 0015). A saved game in `nomove` cannot be read by an older app version, which then starts a new game; updates install automatically (ADR 0003), so this window is short.
