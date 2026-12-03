/** Number of points on the board. */
export const POINT_COUNT = 24;

/**
 * Pip distance of a checker on the bar. A point's number seen from Black is
 * `BAR_PIP - point`.
 */
export const BAR_PIP = POINT_COUNT + 1;

/** Length of `Position.pts`: points 1–24 plus the unused slots 0 and 25. */
export const POSITION_SLOTS = POINT_COUNT + 2;

/** Points in a home board; also the points in each quarter of the board. */
export const HOME_BOARD_POINTS = 6;

/** Checkers each player owns. */
export const CHECKERS_PER_PLAYER = 15;

/** Faces of a die. */
export const DIE_FACES = 6;

/** Dice rolled in a regular turn. */
export const ROLL_DICE_COUNT = 2;

/** Dice played after rolling doubles. */
export const DOUBLES_DICE_COUNT = 4;

/** Dice each player rolls for the opening. */
export const OPENING_DICE_COUNT = 1;

/** Opening die value while the player has not rolled yet. */
export const NOT_ROLLED = 0;

/** Turns in one round (one per player). */
export const TURNS_PER_ROUND = 2;

/** Stands for "no player": a centred cube's owner, or the winner of an unfinished game. */
export const NO_PLAYER = -1;

/** Cube value at the start of a game, before anyone doubles. */
export const INITIAL_CUBE_VALUE = 1;

/** Factor the cube value grows by with each double. */
export const CUBE_FACTOR = 2;

/** Highest value the doubling cube can reach. */
export const MAX_CUBE = 64;

/** Result level of a dropped double (scores the cube value). */
export const RESULT_DROPPED = 0;

/** Result level of a single game. */
export const RESULT_SINGLE = 1;

/** Result level of a gammon: the loser has borne off nothing. */
export const RESULT_GAMMON = 2;

/** Result level of a backgammon: a gammon with a loser's checker on the bar or in the winner's home board. */
export const RESULT_BACKGAMMON = 3;

/** Most points a single game can score. */
export const MAX_GAME_POINTS = RESULT_BACKGAMMON * MAX_CUBE;

/** Signed checker counts of the starting position by point (positive = White, negative = Black). */
export const STARTING_POINTS: Readonly<Record<number, number>> = {
  24: 2,
  13: 5,
  8: 3,
  6: 5,
  1: -2,
  12: -5,
  17: -3,
  19: -5,
};
