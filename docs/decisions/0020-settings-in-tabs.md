# 0020. Settings in tabs with a constant size

Date: 2026-12-25 · Status: accepted

## Context
Every new setting made the settings dialog fuller, until names, rules, options and build information filled one two-column page (issue #41). On e-ink, anything that moves or resizes the dialog refreshes a large part of the screen (ADR 0015).

## Decision
- The settings are grouped by meaning into five tabs: Players, Rules, Gameplay, Display and About. Save and Cancel stay below them and always apply to all tabs.
- All panels stay rendered in the same grid cell; only the selected one is visible. The cell is therefore as high as the largest group on the current screen, without a fixed height to maintain. On a low screen the cell shrinks and each panel scrolls on its own.
- Hidden panels use `visibility: hidden` and `aria-hidden`, so their controls can be neither focused nor read out. The tab row follows the ARIA tabs pattern with arrow keys, Home and End.
- `Tabs` is a general component in `src/features/dialogs/`. The selected tab is local UI state and is not persisted.

## Rejected
- **Category list on the left:** room for more groups, but a taller dialog with empty space, and tight on narrow screens. The next choice if the tab row gets too full.
- **Accordion:** changes the size of the dialog with every tap.
- **Framed groups on one page:** no extra taps, but still full, and needs scrolling on small screens.
- **Fixed minimum height in pixels:** wrong as soon as text wraps or a setting is added.

## Consequences
Switching tabs repaints only the tab row and the panel area. A new setting goes into the tab it belongs to; if it makes the largest group larger, the dialog grows on every tab.
