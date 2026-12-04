# 0013. Remove the forced landscape setting

Date: 2026-12-03 · Status: accepted · Supersedes the forced-landscape part of [ADR 0011](0011-optional-hints-and-exact-bear-off.md) · Refined by [ADR 0017](0017-landscape-only-pwa.md)

## Context
Version 1.1.0 added the setting “Always use the landscape layout” (`landscape`). It only overrode the detected window orientation without rotating the screen, and on the device it did not work as expected.

## Decision
The setting is removed. The layout follows the window orientation alone (`useViewport().portrait`). To keep the landscape layout, players use the device's rotation lock.

## Consequences
`sanitizeSettings` builds a fresh object from the known fields, so a stored `landscape` value is dropped on the next load without a migration; all other settings are kept.
