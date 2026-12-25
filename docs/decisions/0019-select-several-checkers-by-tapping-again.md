# 0019. Select several checkers by tapping the stack again

Date: 2026-12-25 · Status: accepted

## Context
A double is played four times, and every checker took two taps: eight taps for four checkers from one point (issue #37). Moves are final, so a faster way must not make wrong moves easier. The rules engine already contains the group moves, because `allSequences` lists every order of play.

## Decision
- Tapping the selected stack again adds one checker, up to `maxGroupSize`: the longest run of the same move at the start of a legal sequence. The next tap clears the selection. After a roll of two different dice the maximum is one, so nothing changes there.
- `targetsFor` takes the group size and offers only stops that the whole group reaches. A target's moves are played in one `doMoves` call.
- `selectedCount` lives next to `selected` in the game store and is not persisted, like the selection itself.
- Every selected checker gets a ring. Marker labels show the dice per checker, so `2×3` still means two steps and never two checkers.
- The bar draws up to four checkers instead of three, so four rings are visible.

## Rejected
- **Tapping the n-th checker of the stack** to select n: always two taps, but it needs precise taps, and a tap on the base of a stack, harmless today, would select several checkers.
- **Choosing the number at the target:** crowded on occupied points, and easy to confuse with the `2×3` label.
- **Asking in a dialog:** covers the board, refreshes most of the e-ink screen and adds a tap even for one checker.

## Consequences
Moving n checkers takes n + 1 taps instead of 2n. After a double, a second tap no longer clears the selection unless only one checker can move. Adding a checker repaints only the selection layer and the outlines of targets that drop out (ADR 0015).
