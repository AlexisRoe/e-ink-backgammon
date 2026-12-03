# 0011. Optional move hints, exact bear-off rule, forced landscape and win statistic

Date: 2026-12-02 · Status: accepted

## Context
Experienced players want to find moves themselves, without the outlined targets. Some house rules bear off only with the exact number. Players also want a quick tally of how often each colour has won.

## Decision
- **Move hints** (`hints`, default on) only control what is drawn: point outlines, the tray outline and the target markers. Targets are still computed, so tapping a reachable point moves as before and every rule still applies. The selection ring and the boxed source numbers stay.
- **Exact bear-off** (`exactBearOff`, default off) is a flag of the pure engine (`singleMoves`, `allSequences`). The rule is **fixed per game**: `createGame` copies the setting into `Game.exactBearOff`, and the turn logic reads it from the game, not the settings. Changing the setting therefore applies from the next game. Reading it live could make moves already played this turn illegal after a reload. The field is optional, so games saved before this change load with the standard rule.
- **Forced landscape** (`landscape`, default off; *removed, superseded by [ADR 0013](0013-remove-forced-landscape.md)*): when on, the app uses the landscape layout even when the window is taller than wide. The setting only overrides the detected orientation; the board keeps re-measuring on resize. The screen itself is not rotated; the device's rotation lock handles that.
- **Win statistic:** completed games and wins per colour (White, Black) are derived from the history with `winStats`. They are counted by colour index, not by name, so renaming a player does not split the count. Clearing the history resets them, as it does the per-player totals.

## Consequences
New settings fall back to their defaults through `sanitizeSettings`, so existing installations keep their other settings. With exact bear-off, turns without a legal move are more common at the end of a game; they are skipped with the usual note.
