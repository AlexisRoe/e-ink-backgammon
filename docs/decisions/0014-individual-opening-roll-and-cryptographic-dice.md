# 0014. Individual opening roll and cryptographic dice

Date: 2026-12-03 · Status: accepted

## Context
The opening roll rolled both players' dice with one tap, and the winner played those two numbers straight away. At the table, players want to roll their own die, see who won, and then roll for the first move. Dice values came from `Math.random`, which is a fast but non-cryptographic generator (xorshift128+ in V8) and the mapping `floor(r * 6)` relies on its quality.

## Decision
- **Opening:** `applyOpeningDie(player, value)` stores one die per player. When both are set, a tie keeps the phase `opening` (the next roll clears both dice); otherwise the winner gets the turn in phase `preroll` with no dice. `openDice` stays visible until the winner's first roll (`applyRoll` clears it); the loser's die is shown as used.
- This deliberately differs from the standard rule (the winner plays the opening numbers): the winner rolls two fresh dice. Doubling is not offered before the first turn is played (`canDouble` requires `turns > 0`), and a game counts as untouched (`isUntouched`: no history entry, no confirmation for a new game, no resign) until the winner has rolled.
- **Randomness:** `rollDie` uses `crypto.getRandomValues` with rejection sampling: bytes ≥ 252 are discarded, so `1 + byte % 6` gives every face exactly probability 1/6. Web Crypto is built into every supported browser, works offline and needs no dependency or CSP change.

## Consequences
Persisted games keep their shape; an old game stored in a tie is resolved by the next roll. Tests mock `crypto.getRandomValues` instead of `Math.random`.
