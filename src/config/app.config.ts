/** How often an open app checks for a new version while online, in milliseconds. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Delay between two hard-cut frames of the dice roll animation, in milliseconds. */
export const ROLL_FRAME_MS = 130;

/** Pause after the last roll frame before the dice count, in milliseconds. */
export const ROLL_SETTLE_MS = 220;

/**
 * Choices for the seconds a roll without legal moves stays on screen before the
 * turn passes by itself; 0 passes it at once.
 */
export const NO_MOVE_SECONDS = [0, 1, 2, 3] as const;

/** One of {@link NO_MOVE_SECONDS}. */
export type NoMoveSeconds = (typeof NO_MOVE_SECONDS)[number];

/** Seconds a roll without legal moves stays on screen unless the settings say otherwise. */
export const DEFAULT_NO_MOVE_SECONDS: NoMoveSeconds = 3;

/** Length of one countdown step, in milliseconds. */
export const COUNTDOWN_TICK_MS = 1000;

/** Debounce for re-layout after the window is resized, in milliseconds. */
export const RESIZE_DEBOUNCE_MS = 150;

/** Maximum length of a player name. */
export const NAME_MAX_LENGTH = 16;
