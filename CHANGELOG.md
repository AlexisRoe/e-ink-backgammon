# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/). Detailed release documents are in [docs/releases](docs/releases) and published as [GitHub Releases](https://github.com/AlexisRoe/e-ink-backgammon/releases).

## [1.10.2] – 2027-01-02

Clearer About tab. Release document: [docs/releases/v1.10.2.md](docs/releases/v1.10.2.md).

### Changed
- The About tab in the settings shows its entries in two columns with larger values, as in E-ink Solitaire.

## [1.10.1] – 2027-01-02

Updated build tool; nothing changes in the game. Release document: [docs/releases/v1.10.1.md](docs/releases/v1.10.1.md).

### Changed
- Vite 8.4.6.

## [1.10.0] – 2027-01-02

A new look with the author's own component library. Release document: [docs/releases/v1.10.0.md](docs/releases/v1.10.0.md).

### Changed
- Buttons, dialogs, tabs, form fields, the history table and the icons now come from `e-ink-ui-lib`, in its square-cornered look. The board keeps its design.
- The font is JetBrains Mono instead of Atkinson Hyperlegible, also for the numbers on the board.
- The name fields in the settings have a button to clear them.
- "Clear history" moved from the bottom of the history to the row above the table, and the whole history scrolls below its title, with the column titles staying in view.

### Fixed
- The dashed rings of selected checkers no longer reach into the neighbouring checkers of the stack.

## [1.9.1] – 2027-01-01

Updated tools and libraries; nothing changes in the game. Release document: [docs/releases/v1.9.1.md](docs/releases/v1.9.1.md).

### Changed
- Node.js 26.15.1 and TypeScript 7.1.2 for development and the build.
- zustand 5.1.1, Vite 8.4.5, @vitejs/plugin-react 6.4.0, Biome 2.6.12 and @types/node 26.6.12.

## [1.9.0] – 2026-12-25

Tidier settings. Release document: [docs/releases/v1.9.0.md](docs/releases/v1.9.0.md).

### Changed
- **Settings in tabs** (#41): Players, Rules, Gameplay, Display and About, which replaces the footer with the build information. The dialog keeps its size on every tab, and Save and Cancel are always visible and apply to all tabs.

## [1.8.0] – 2026-12-25

Doubles in fewer taps. Release document: [docs/releases/v1.8.0.md](docs/releases/v1.8.0.md).

### Added
- **Move several checkers at once after a double** (#37): tapping the same stack again selects one more checker, up to as many as can move together. One tap on the target moves them all. Works from the bar and when bearing off.

### Changed
- After a double, the second tap on a stack adds a checker instead of clearing the selection; one more tap after the last possible checker clears it. Other rolls behave as before.
- Up to four checkers are drawn on the bar before a number shows the count; it was three.

## [1.7.0] – 2026-12-25

You decide how long a roll without a move stays on screen. Release document: [docs/releases/v1.7.0.md](docs/releases/v1.7.0.md).

### Added
- **"Hand over when no move is possible" in the settings** (#36): Immediately, 1, 2 or 3 seconds. The default stays at 3 seconds. With "Immediately", the turn passes right after the roll, and the opponent still sees "rolled 6-5: no move".

## [1.6.0] – 2026-12-25

A board without numbers, for those who like it calmer. Release document: [docs/releases/v1.6.0.md](docs/releases/v1.6.0.md).

### Added
- **"Show numbers below field" in the settings** (#35), on by default. Switched off, the point numbers around the board are not drawn. The black boxes of the points you can move from stay, without a number.

## [1.5.1] – 2026-12-25

The turn button moves to the right. Release document: [docs/releases/v1.5.1.md](docs/releases/v1.5.1.md).

### Changed
- **Turn button on the right:** in face-to-face play, the round button that turns a dialog sits in the top-right corner instead of next to the title.

## [1.5.0] – 2026-12-25

Dialogs that turn to the other player. Release document: [docs/releases/v1.5.0.md](docs/releases/v1.5.0.md).

### Added
- **Turn button in every dialog** (#27): in face-to-face play, a round button in the top-left corner turns the open dialog to the other player and back. Dialogs opened from a turned dialog keep its direction.

## [1.4.0] – 2026-12-25

A history that fits the screen and shows the games played to the end. Release document: [docs/releases/v1.4.0.md](docs/releases/v1.4.0.md).

### Added
- **"Show all games" in the history** (#26), off each time the dialog opens. When off, only fully played games are listed and counted; resigned games, declined doubles and abandoned games are hidden. The stored history is unchanged.

### Fixed
- **The history dialog always fits the screen** (#26): title, numbers and buttons stay in place, and only the list of games scrolls below its column headings.

## [1.3.3] – 2026-12-25

A calmer board when a move can hit. Release document: [docs/releases/v1.3.3.md](docs/releases/v1.3.3.md).

### Removed
- **Dotted stone on the bar** (#25): a move that can hit no longer draws a stone on the bar. The crosshair marker and the black "HIT" tooltip stay.

## [1.3.2] – 2026-12-25

Maintenance release without visible changes to the game. Release document: [docs/releases/v1.3.2.md](docs/releases/v1.3.2.md).

### Changed
- **Dependencies updated:** the bundled Atkinson Hyperlegible font package 5.3.1, Vite 8.4.4 and its React plugin 6.3.1, Biome 2.6.11, jsdom 31.3.0, user-event 14.6.15 and newer React type definitions.
- **Pipelines updated:** `actions/setup-node` 7.2.0 and CodeQL 4.39.7.

## [1.3.1] – 2026-12-12

Clearer hits, a visible no-move roll and face-to-face text for Black. Release document: [docs/releases/v1.3.1.md](docs/releases/v1.3.1.md).

### Fixed
- **Face-to-face play turns all of Black's text** (#19), not only Black's rail: the point numbers while Black is on turn, the count on Black's tall stacks and bar checkers, Black's borne-off count, the cube when Black owns it, the target markers on Black's turn, and the dialogs that belong to Black (the menu and everything opened from it when Black tapped it, the route choice on Black's turn, and the result when Black wins).
- **Rolls without a legal move stay visible:** the dice stay on screen with "No move possible" and a three-second countdown before the turn passes, so the roll can be seen on e-ink. "Hand over" passes the turn at once (ADR 0018, issue #17).
- **Hits are clearer** (#18): with move hints on, the marker on a point where the move hits has a crosshair edge, a black "HIT" tooltip sits above it, and a dotted stone on the bar shows where the hit checker will go.

## [1.3.0] – 2026-12-04

The installed app opens in landscape. Release document: [docs/releases/v1.3.0.md](docs/releases/v1.3.0.md).

### Changed
- **Landscape only when installed:** the installed app opens in landscape and stays there, however the tablet is held, so the rotation lock is no longer needed. In a plain browser tab the layout still follows the screen (ADR 0017).

### Fixed
- **Settings dialog:** the checkboxes in the two columns line up row by row, also when a label wraps onto a second line.

## [1.2.2] – 2026-12-03

Maintenance release without visible changes to the game. Release document: [docs/releases/v1.2.2.md](docs/releases/v1.2.2.md).

### Changed
- **Readable code:** descriptive names, documentation on every type and function, and a clearer structure. Components only render; the game-screen logic and the board layout moved into hooks, calculations into tested utils (ADR 0016). Saved games, settings and history load unchanged.
- **No magic numbers:** game rules (board size, checkers, dice, cube, result levels), theme colours and drawing sizes are named, documented constants instead of bare numbers and strings.
- **More tests:** snapshot tests guard the drawing of the board, the dice and the panel icons, and new unit tests cover the moved helpers.

## [1.2.1] – 2026-12-03

Fewer screen refreshes on e-ink. Release document: [docs/releases/v1.2.1.md](docs/releases/v1.2.1.md).

### Changed
- **Fewer e-ink refreshes:** the board and the player rails only redraw the parts that actually change. Selecting a checker, moving or rolling no longer refreshes unrelated areas, and the rail no longer shifts when dice appear (ADR 0015).
- **Source numbers stay visible while a checker is selected,** instead of disappearing on every tap.
- **Buttons no longer fade during the dice animation;** taps during the animation are ignored.

## [1.2.0] – 2026-12-03

A new start of the game: each player rolls their own opening die, and the winner rolls again for the first move. Fairer dice. Release document: [docs/releases/v1.2.0.md](docs/releases/v1.2.0.md).

### Changed
- **Opening roll per player:** each player rolls their own die from their own panel, with its own roll animation. Both results stay visible, the losing die is crossed out, and the winner rolls both dice again for the first move. Ties re-roll. Doubling is possible from the second turn on.
- **Fairer dice:** all rolls use the browser's cryptographic random generator without modulo bias instead of `Math.random` (ADR 0014).

## [1.1.2] – 2026-12-03

Removes the forced landscape setting. Release document: [docs/releases/v1.1.2.md](docs/releases/v1.1.2.md).

### Removed
- **Setting “Always use the landscape layout”:** it did not work as expected. The layout follows the screen orientation again; use the device's rotation lock to keep landscape. A stored value of the old setting is ignored (ADR 0013).

## [1.1.1] – 2026-12-02

Maintenance release without visible changes to the game. Release document: [docs/releases/v1.1.1.md](docs/releases/v1.1.1.md).

### Changed
- **Build tooling updated:** Vite 8.4.0, Vitest 5.1.2, Biome 2.6.9 and newer React type definitions.
- **Separate pipelines:** lint, tests, build and security checks run as their own GitHub workflows. The security workflow also scans for secrets, audits the workflows and runs weekly on `main` (ADR 0012).

## [1.1.0] – 2026-12-02

New settings for move hints, exact bear-off and forced landscape, a win statistic, and a two-column settings dialog. Release document: [docs/releases/v1.1.0.md](docs/releases/v1.1.0.md).

### Added
- **Setting “Show possible moves of a selected checker”** (on by default). When off, the reachable points are not outlined; tapping a legal point still moves and every rule still applies.
- **Setting “Bear off only with the exact number”** (off by default). When on, a higher die no longer bears off from the highest point. The rule is fixed when a game starts and applies from the next game.
- **Setting “Always use the landscape layout”** (off by default). When on, the board stays in landscape even on a portrait screen.
- **Win statistic** in the history: completed games and wins for White and Black.

### Changed
- **Settings** use a wider dialog with two columns: Players and Rules on the left, Board and display (theme on top) on the right. The build information is shown as a 2×2 grid.

### Fixed
- Counts of zero are written in the plural (“0 wins”).

## [1.0.0] – 2026-12-01

First release: the e-ink prototype as an installable, offline-first PWA. Release document: [docs/releases/v1.0.0.md](docs/releases/v1.0.0.md).

### Added
- **Game rules:** full backgammon for two players on one device. Opening roll with one die each (ties re-roll), doubles played four times, as many dice as possible, the higher die when only one can be played, hitting, entering from the bar, bearing off with the exact or a higher number.
- **Moving by tapping:** a selected checker shows every reachable point (single steps and combined stops) with the dice used and a **HIT** mark. Movable points have their number in a black box. Bar checkers are selected automatically. Moves are final and the turn passes by itself; a turn without legal moves is skipped with a note.
- **Route choice** when two routes reach the same point with different hits.
- **Last-move hints:** dashed rings where the opponent's checkers landed.
- **Doubling cube** (optional) with Double / Take / Drop, the cube shown at its owner's tray, up to 64.
- **Scoring:** single game, gammon, backgammon times the cube; optional Jacoby rule; resign for either player from the menu.
- **Game over** dialog with points, result, cube and rounds.
- **History** of finished and abandoned games with totals per player; clear after confirmation.
- **Layouts:** landscape (rails top and bottom) and portrait (board turned, rails left and right); point numbers shown from the side of the player to move; Black's rail can be turned upside down for face-to-face play.
- **E-ink dice animation** of hard-cut frames (optional).
- **Settings:** player names, dice animation, doubling cube, Jacoby rule, face-to-face rail, **light/dark theme (light by default)**, and an **About** block with application name, version, build time and GitHub commit.
- **Rules in brief** inside the app.
- **Offline-first PWA:** installable, fully precached, works without a connection.
- **Automatic updates:** new versions install and load without user interaction. The running game is kept across the reload.
- **Resume:** game, history and settings are stored locally and validated on load.

### Security
- Strict Content-Security-Policy with Trusted Types, HSTS, COOP, `Referrer-Policy: no-referrer` and `Permissions-Policy` via `public/_headers`.
- Self-hosted font instead of Google Fonts; no third-party origins.
- Hardened development setup: exact dependency pins, `ignore-scripts`, `npm audit` and signature checks, SHA-pinned GitHub Actions, CodeQL, dependency review, gitleaks and Dependabot.

[1.9.1]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.9.1
[1.9.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.9.0
[1.8.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.8.0
[1.7.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.7.0
[1.6.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.6.0
[1.5.1]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.5.1
[1.5.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.5.0
[1.4.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.4.0
[1.3.3]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.3.3
[1.3.2]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.3.2
[1.3.1]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.3.1
[1.3.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.3.0
[1.2.2]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.2.2
[1.2.1]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.2.1
[1.2.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.2.0
[1.1.2]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.1.2
[1.1.1]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.1.1
[1.1.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.1.0
[1.0.0]: https://github.com/AlexisRoe/e-ink-backgammon/releases/tag/v1.0.0
