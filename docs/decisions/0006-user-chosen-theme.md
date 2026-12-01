# 0006. Light and dark theme chosen in the settings

Date: 2026-12-01 · Status: accepted

## Context
The prototype follows `prefers-color-scheme`. On e-ink devices the system setting is often missing or wrong, and players want to choose.

## Decision
- Settings has a **Theme: Light / Dark** choice. Light is the default; the system preference is not used.
- `useThemeEffect` sets `data-theme` on `<html>` and updates the `theme-color` meta tag. `index.html` starts with `data-theme="light"`, so the first paint is light.
- The CSS defines the tokens `--paper`, `--ink`, `--mid`, `--soft` and `--veil` per theme. Checker colours stay fixed: White is always white, Black always black.

## Consequences
The theme is stored with the other settings and applies right after saving.
