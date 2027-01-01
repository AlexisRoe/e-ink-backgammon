# 0022. UI components and font from e-ink-ui-lib

Date: 2027-01-01 · Status: accepted

## Context
The app drew its own buttons, dialogs, tabs, form fields and table (ADR 0001) and bundled its own font (ADR 0004). `e-ink-ui-lib`, by the same author, offers these for e-ink, including dialogs that turn to the other player and tabs that keep their size.

## Decision
- Add `e-ink-ui-lib` (exact pin) and use it for everything except the board, the dice and the checker chips. Its `useStableCallback` and `scheduleUpdateChecks` replace our copies.
- The library is permanently exempt from the seven-day cooldown for new versions, because we publish it ourselves. Its dependencies are not ours: `@tabler/icons-react`, `jsbarcode` and `qrcode-generator` come in at the exact versions it pins.
- Import its CSS per component in `src/styles/ui-lib.css`, not the full `style.css`. That file also resets the whole page, removes the focus outlines and puts a greyscale filter on `#root`.
- Map its colour tokens to ours, so both themes keep working (ADR 0006).
- Use its main font JetBrains Mono, which replaces `@fontsource/atkinson-hyperlegible`. Inter, its font for small labels, is left out because it would add 875 kB to the offline cache. The package does not export its font files, so the CSS refers to them by path in `node_modules`.

## Consequences
Less code of our own for dialogs and forms, but a larger download. Our layout adjustments rely on the library's class names, and the font on its file name, so check the screenshots after each update.
