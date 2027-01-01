# E-ink Backgammon

[![Lint](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/lint.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/lint.yml)
[![Test](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/test.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/test.yml)
[![Build](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/build.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/build.yml)
[![Security](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/security.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/security.yml)
[![CodeQL](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/codeql.yml/badge.svg)](https://github.com/AlexisRoe/e-ink-backgammon/actions/workflows/codeql.yml)

Backgammon for two players on one tablet, designed for e-ink displays. The board looks like it was printed in black ink on paper: no colours, no fades, only hard redraws. The app is a Progressive Web App: after the first visit it works fully offline, installs to the home screen and updates itself.

![Board in landscape with a selected checker and its targets](screenshots/board-landscape.png)

## Contents

- [E-ink Backgammon](#e-ink-backgammon)
  - [Contents](#contents)
  - [Why this app](#why-this-app)
  - [Security by Design](#security-by-design)
  - [Features](#features)
  - [How to play](#how-to-play)
  - [Screenshots](#screenshots)
  - [Technologies](#technologies)
  - [Architecture](#architecture)
  - [Development](#development)
  - [Release and deployment](#release-and-deployment)
  - [Further documentation](#further-documentation)
  - [License](#license)

## Why this app

I play backgammon with my partner on a wooden board. That is inconvenient when travelling, especially on planes or in cars. Travel boards exist, but they are small and take extra space in the luggage. I already read books on an e-ink tablet, so I wanted to play backgammon on it too: one device, two players, no extra board.

## Security by Design

Security is built in from the development environment to delivery:

- **Development setup:** dependencies are pinned to exact versions and installed with `npm ci` and npm lifecycle scripts turned off (`ignore-scripts=true`). GitHub Actions are pinned to commit SHAs and run with read-only permissions. Dependabot proposes updates weekly, after a 7-day cooldown ([ADR 0002](docs/decisions/0002-supply-chain-hardening.md)).
- **Pipelines:** every concern runs in its own GitHub workflow on pull requests and on `main` ([ADR 0012](docs/decisions/0012-separate-ci-and-security-pipelines.md)). **Security** runs dependency review, `npm audit` with signature checks, gitleaks secret scanning and a zizmor audit of the workflows, and it also runs weekly. **CodeQL** runs static analysis. **Lint**, **Test** and **Build** check style and types, tests with coverage, and the production build.
- **Delivery:** only static files are served via Cloudflare, with a strict Content-Security-Policy: own origin only, no inline scripts, no `eval`, Trusted Types required. HSTS, `Referrer-Policy: no-referrer`, COOP and a restrictive `Permissions-Policy` are set as well ([`public/_headers`](public/_headers)).
- **Privacy:** there is no backend, no analytics and no third-party origin. Even the font is self-hosted. The game, history and settings stay in the browser's local storage and are validated whenever they are loaded.

Details: [SECURITY.md](SECURITY.md) and the [ADRs](docs/decisions).

## Features

| Area                  | What you get                                                                                                                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Rules**             | Full backgammon rules. Opening roll with one die each, rolled by each player; the higher die starts and rolls again; ties re-roll. Dice use the browser's cryptographic random generator. Doubles are played four times. You must use as many dice as possible, and the higher die when only one can be played. Hitting blots, entering from the bar, bearing off with the exact or a higher number (optionally only the exact number, set in the settings and fixed per game).                  |
| **Moving**            | Tap a checker and every point it can reach is outlined: single steps and every combined stop, labelled with the dice used (`6`, `3+5`, `3×2`). Where a blot is hit, the marker has a crosshair edge with a black **HIT** tooltip above it. Points you can move from have their number in a black box; the boxes stay while a checker is selected. A checker on the bar is selected automatically. The outlines can be turned off in the settings; tapping still moves. |
| **Several checkers**  | After a double, tap the same stack again to select one more checker, up to as many as can move together (four at most). Every selected checker gets a dashed ring, only targets all of them can reach are offered, and one tap on the target moves them all. One more tap after the last checker clears the selection. Works from the bar and when bearing off. |
| **Route choice**      | If two routes reach the same point but hit different blots, the app asks which route to take.                                                                                                                                                                                                    |
| **Turn flow**         | Moves are final. The turn passes by itself once every playable die is used. When no move is possible, the dice stay on screen with "No move possible" and a countdown of three seconds before the turn passes (1, 2 or 3 seconds, or none at all, set in the settings); "Hand over" passes it at once. The opponent then sees "rolled 6-5: no move". Dashed rings show where the opponent's checkers landed last turn.                                                                                    |
| **Doubling cube**     | Double before rolling, then take or drop. The cube moves to its owner's side, up to 64. It can be turned off in the settings.                                                                                                                                                                    |
| **Scoring**           | Single game, gammon (2×) and backgammon (3×), times the cube. Optional Jacoby rule. Players can resign at any time with the result the board shows.                                                                                                                                              |
| **Dice animation**    | An e-ink friendly roll of six hard-cut frames, where the dice jump and tilt, then settle. It can be turned off.                                                                                                                                                                                  |
| **Few refreshes**     | Built for e-ink: every tap only redraws what actually changes. Selecting a checker redraws the selection and its targets, a move the affected stacks, a roll only the rolling player's dice. Rails keep a fixed layout, and buttons do not fade during the roll. |
| **History**           | Fully played games with date, players, result, rounds and points, plus wins for White and Black, and wins and points per player. "Show all games" adds resigned games, declined doubles and abandoned games to the list and the numbers. Only the list scrolls; title, numbers and buttons stay in place. The history can be cleared after a confirmation.                                                                                                                                        |
| **Two-player layout** | The player rails run along the board's long sides: top and bottom in landscape, the orientation of the installed app. In a browser tab held upright, the board is turned and the rails run left and right. Black's side can be turned upside down for face-to-face play: Black's rail and all of Black's text on the board and in Black's dialogs. A round button in the top-right corner of every dialog then turns it to the other player. Point numbers are shown from the side of the player to move; they can be turned off in the settings, and the black boxes of the points you can move from stay.                                                                                             |
| **Themes**            | Light (default) and dark, chosen in the settings. Checkers keep their colours in both themes.                                                                                                                                                                                                    |
| **Offline & updates** | Installable PWA that works fully offline and opens in landscape. New versions install and load automatically, with no prompt and no lost game.                                                                                                                                                                          |
| **Resume**            | Close the app at any point and continue exactly where you stopped.                                                                                                                                                                                                                               |
| **About**             | The About tab of the settings shows the application name, version, build time and the GitHub commit of the running build.                                                                                                                                                                                              |

## How to play

1. Open the app (locally: `npm run dev`, see [Development](#development)). Optionally choose **Install app** or **Add to Home Screen** in the browser menu.
2. Each player taps **Roll** in their own panel to roll one die. The higher die starts (the other die is shown crossed out), taps **Roll** again and makes the first move. Ties re-roll.
3. Tap one of your checkers (its point number is in a black box), then tap one of the outlined targets. After a double, tap the same stack several times to move up to four checkers at once. Repeat until the turn passes by itself.
4. Before rolling you can **Double**; your opponent then has to **Take** or **Drop**.
5. The menu (☰ in each rail) has New game, History, Settings, Rules and Resign.

White moves from point 24 toward 1, Black the opposite way. The short rules are also in the app under **Menu → Rules**.

## Screenshots

|                                                                                                                                                   |                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| ![Landscape board with targets](screenshots/board-landscape.png) **Landscape:** selected checker with a single step that hits and a combined stop | ![Dark theme](screenshots/board-dark.png) **Dark theme**, chosen in the settings                            |
| ![Portrait board](screenshots/board-portrait.png) **Portrait (browser tab):** board turned, rails left and right                                                | ![Face to face](screenshots/face-to-face.png) **Face to face:** Black's rail upside down, last-move rings   |
| ![Opening roll](screenshots/opening.png) **Opening:** the higher die starts, the other is crossed out                                             | ![Before the roll](screenshots/last-move.png) **Before the roll:** Roll / Double, where the opponent landed |
| ![Double offered](screenshots/double-offer.png) **Double offered:** Take or Drop                                                                  | ![Route choice](screenshots/route-choice.png) **Route choice:** same target, different hits                 |
| ![Game over](screenshots/game-over.png) **Game over:** points, result and rounds                                                                  | ![History](screenshots/history.png) **History** with totals per player                                      |
| ![Settings](screenshots/settings.png) **Settings:** grouped into five tabs                                                             | ![Rules](screenshots/rules.png) **Rules in brief**                                                          |
| ![Dialog turned to the other player](screenshots/turned-dialog.png) **Turned dialog:** the button with the two arrows turns any dialog in face-to-face play | ![Board without point numbers](screenshots/no-numbers.png) **Numbers off:** the black boxes still mark the points you can move from |
| ![Two checkers selected after a double](screenshots/several-checkers.png) **Several checkers:** after a double, two selected checkers and the targets both can reach | |

## Technologies

| Purpose     | Technology                                                                    |
| ----------- | ----------------------------------------------------------------------------- |
| UI          | React 19, TypeScript (strict), `e-ink-ui-lib`, plain CSS, SVG via JSX         |
| State       | zustand with validated localStorage persistence                               |
| Build & PWA | Vite, vite-plugin-pwa (Workbox, precache, auto update)                        |
| Font        | JetBrains Mono from `e-ink-ui-lib` (self-hosted)                              |
| Quality     | Biome (lint + format), Vitest + Testing Library (coverage thresholds), CodeQL |
| Hosting     | Cloudflare Workers (static assets) via Workers Builds                         |

## Architecture

```
src/
  engine/       pure rules: positions, legal move sequences, targets, scoring (no React)
  stores/       game flow, history and settings (zustand), persisted to localStorage
  storage/      localStorage access and type guards for untrusted data
  features/
    board/      SVG board in memoised layers, layout hook, geometry, hit testing, tap handling
    panel/      player rails: name, dice, message, buttons
    dice/       die SVG and the hard-cut roll animation
    dialogs/    menu, settings (tabs, + about), history, rules, game over, route choice
  hooks/        PWA auto update, Trusted Types policy, theme, viewport
  app/          game-screen hook (rolls, taps, dialogs) and the composition of rails, board and dialogs
```

The rules engine is a typed port of the prototype's engine ([ADR 0008](docs/decisions/0008-pure-rules-engine.md)). The board and rails re-render only the parts whose content changes, so the e-ink screen refreshes as little as possible ([ADR 0015](docs/decisions/0015-minimal-repaint-for-e-ink.md)). The game store receives dice values from the UI, so the whole game flow can be tested deterministically. Components only render; behaviour lives in hooks and calculations in pure, tested utils ([ADR 0016](docs/decisions/0016-logic-in-hooks-and-utils.md)).

## Development

Requirements: Node.js as in `.nvmrc` (26.15.1) and npm.

```sh
nvm use
npm ci
npm run dev          # development server
npm run check        # lint + typecheck + tests with coverage + build
npm run security     # npm audit (high) + signature verification
npm run preview      # serve the production build
npm run screenshots  # regenerate README screenshots (needs preview + Chrome)
```

Coding conventions are in [CLAUDE.md](CLAUDE.md).

## Release and deployment

- Changes go through pull requests into `main`. The Lint, Test, Build, Security and CodeQL workflows must be green.
- Every push to `main` is built and deployed by Cloudflare Workers Builds ([ADR 0007](docs/decisions/0007-deploy-via-cloudflare-workers-builds.md)).
- Releases follow Semantic Versioning: bump `package.json`, add a section to [CHANGELOG.md](CHANGELOG.md), write `docs/releases/vX.Y.Z.md`, tag `vX.Y.Z` and publish a GitHub release with that document as its notes.
- Installed apps pick up a new version at their next start, or within an hour while online.

## Further documentation

- [CHANGELOG.md](CHANGELOG.md)
- [Release documents](docs/releases)
- [SECURITY.md](SECURITY.md)
- [Architecture decisions](docs/decisions)

## License

[MIT](LICENSE)
