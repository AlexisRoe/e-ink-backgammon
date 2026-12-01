# 0005. Local persistence with validation on load

Date: 2026-12-01 · Status: accepted

## Context
The game, the history and the settings must survive reloads (including automatic updates, ADR 0003) and stay on the device. localStorage content can be stale, corrupted or edited by hand.

## Decision
- Three zustand stores write JSON to localStorage under the prototype's keys: `bg_game_v1`, `bg_history_v1` and `bg_settings_v1` (`src/storage/storage.constants.ts`).
- Everything read back is treated as untrusted. `src/storage/guards.utils.ts` checks the game structurally (26 points, 15 checkers per side, valid phases, dice and moves, consistent move/over state); invalid data falls back to a new game. History entries are filtered one by one. Settings are repaired field by field, so a missing field never resets the others.
- The selection on the board and the animation state are UI state and are not stored.
- No data leaves the device.

## Consequences
Clearing site data deletes the history. A schema change needs a new key version or a migration in the guards.
