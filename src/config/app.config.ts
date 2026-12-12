/** How often an open app checks for a new version while online, in milliseconds. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Delay between two hard-cut frames of the dice roll animation, in milliseconds. */
export const ROLL_FRAME_MS = 130;

/** Pause after the last roll frame before the dice count, in milliseconds. */
export const ROLL_SETTLE_MS = 220;

/** Seconds a roll without legal moves stays on screen before the turn passes by itself. */
export const NO_MOVE_COUNTDOWN_S = 3;

/** Length of one countdown step, in milliseconds. */
export const COUNTDOWN_TICK_MS = 1000;

/** Debounce for re-layout after the window is resized, in milliseconds. */
export const RESIZE_DEBOUNCE_MS = 150;

/** Maximum length of a player name. */
export const NAME_MAX_LENGTH = 16;
