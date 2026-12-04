# 0003. Offline-first PWA with automatic updates

Date: 2026-12-01 · Status: accepted

## Context
The game is played on e-ink tablets that are often offline and keep the app open for a long time. Updates should reach the device without anyone having to confirm a prompt.

## Decision
- **Offline first.** vite-plugin-pwa (Workbox `generateSW`) precaches every build file: HTML, JS, CSS, the self-hosted font (ADR 0004), icons and the manifest. Navigation falls back to the cached `index.html`. There are no runtime requests to other origins. The manifest locks the installed app to landscape (ADR 0017).
- **Automatic updates.** `registerType: "autoUpdate"` with `skipWaiting` and `clientsClaim`: a new service worker activates right after installing and the page reloads into the new version. `usePwaAutoUpdate` (`src/hooks/pwa-update.hook.ts`) registers the worker and `scheduleUpdateChecks` (`src/hooks/pwa-update.utils.ts`) checks for a new version on start, every hour (`UPDATE_CHECK_INTERVAL_MS`), when the app becomes visible again and when the connection returns. Checks are skipped while offline; failures are ignored, so the cached version keeps working.
- **Nothing is lost on reload.** The running game, settings and history are written to localStorage after every action, and a game in the move phase is resumed exactly where it was. Only the dice roll animation (about one second) and open dialogs are transient.
- `sw.js` and `index.html` are served with `Cache-Control: no-cache` (`public/_headers`), so every check reaches the server.
- **CSP compatibility.** The CSP contains `require-trusted-types-for 'script'`, under which Chrome rejects `navigator.serviceWorker.register("/sw.js")` with a plain string. `installTrustedTypesPolicy` (`src/hooks/trusted-types.utils.ts`, called first in `src/main.tsx`) installs a `default` policy that passes only `/sw.js`. `workbox.inlineWorkboxRuntime: true` bundles the Workbox runtime into `sw.js`, so the worker needs no `importScripts`, which the same CSP would block.

## Consequences
An installed app picks up a release at the next start or within an hour while online, without user interaction. A reload during an opponent's dice animation shows the result without the animation. Verified in headless Chrome with the production headers: the worker takes control, the app reloads offline, and a second build is activated and loaded automatically while the running game is kept.
