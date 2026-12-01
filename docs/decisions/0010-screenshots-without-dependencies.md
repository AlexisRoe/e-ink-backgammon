# 0010. README screenshots via a dependency-free script

Date: 2026-12-01 · Status: accepted

## Context
The README shows screenshots of the real app in many states (moves, dialogs, themes, orientations). Taking them by hand is slow and hard to repeat; a browser automation package would be a large new dependency.

## Decision
`scripts/screenshots.mjs` starts the locally installed Chrome headless and drives it over the DevTools protocol with Node's built-in `WebSocket` and `fetch`. Each scene in `scripts/screenshot-scenes.json` sets a viewport, seeds localStorage with a game, history and settings, optionally taps the board or clicks buttons, and saves a PNG to `screenshots/`. Run it against `npm run preview`.

## Consequences
No new dependency. The script needs Chrome (path configurable via `CHROME_PATH`). Scenes are data, so new states are easy to add.
