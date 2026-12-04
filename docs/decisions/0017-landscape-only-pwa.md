# 0017. Landscape-only installed app

Date: 2026-12-04 · Status: accepted · Refines [ADR 0013](0013-remove-forced-landscape.md)

## Context
The board, the two rails and the dice fit the screen best in landscape. Since [ADR 0013](0013-remove-forced-landscape.md) the layout follows the window orientation, and players had to use the device's rotation lock to keep landscape.

## Decision
The web app manifest (`vite.config.ts`, `VitePWA` → `manifest.orientation`) declares `orientation: "landscape"` instead of `"any"`. The installed app opens in landscape and keeps it, whichever way the tablet is held. The application code is unchanged: `useViewport().portrait` still switches to the portrait layout when the window is taller than wide.

## Consequences
- The orientation lock only applies to the installed (standalone) app. In a plain browser tab, or where the platform ignores the manifest orientation, the portrait layout remains as a fallback.
- Already installed apps pick up the new manifest when the browser refreshes it; on some platforms only after reinstalling the app.
- The device's rotation lock is no longer needed for the installed app.
