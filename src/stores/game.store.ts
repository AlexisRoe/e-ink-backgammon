import { create } from "zustand";
import {
  CHECKERS_PER_PLAYER,
  CUBE_FACTOR,
  INITIAL_CUBE_VALUE,
  NO_PLAYER,
  NOT_ROLLED,
  RESULT_DROPPED,
  TURNS_PER_ROUND,
} from "@/engine/backgammon.constants";
import type { Move, MoveFrom, Player } from "@/engine/backgammon.types";
import type { FinishHow, Game, ResultLevel } from "@/engine/game.types";
import { allSequences, applyMove, resultLevel } from "@/engine/moves.utils";
import { BLACK, clonePosition, newPosition, opponent, WHITE } from "@/engine/position.utils";
import {
  diceFromRoll,
  isComplete,
  isUntouched,
  movableSources,
  rollText,
  scoreResult,
} from "@/engine/turn.utils";
import { isGame } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { useHistoryStore } from "./history.store";
import { useSettingsStore } from "./settings.store";

/** Game state, the legal sequences of the current roll and the selected checker. */
export interface GameData {
  /** The running game (persisted). */
  game: Game;
  /** All maximal legal sequences of the current roll (empty outside the move phase). */
  sequences: Move[][];
  /** Number of moves each sequence has. */
  maxLen: number;
  /** Location of the selected checker, or null. Not persisted. */
  selected: MoveFrom | null;
  /** Number of checkers selected there; more than one only after a double. Not persisted. */
  selectedCount: number;
}

/** Actions that change the game. */
interface GameActions {
  /**
   * Applies `player`'s opening die. When both have rolled, the higher die
   * starts and rolls again; a tie must be re-rolled by both.
   */
  applyOpeningDie: (player: Player, value: number) => void;
  /** Applies a regular roll of the player on turn. */
  applyRoll: (firstDie: number, secondDie: number) => void;
  /** Selects a checker location, or clears the selection with null. */
  select: (src: MoveFrom | null) => void;
  /** Selects one more checker at the selected location. */
  addToSelection: () => void;
  /** Passes the turn after a roll without legal moves. */
  handOver: () => void;
  /** Plays moves for the player on turn; ends the turn when all playable dice are used. */
  doMoves: (moves: readonly Move[]) => void;
  /** The player on turn offers a double. */
  offerDouble: () => void;
  /** The opponent takes the double. */
  take: () => void;
  /** The opponent drops the double and loses the current stake. */
  drop: () => void;
  /** `player` resigns. */
  resign: (player: Player) => void;
  /** Starts a new game; an unfinished game is recorded as not finished. */
  startNew: () => void;
  /** Uses new player names in a game that is not over. */
  renamePlayers: (names: [string, string]) => void;
  /** Reloads the game from localStorage (used on start). */
  load: () => void;
}

/** Game store: state plus actions. */
export type GameState = GameData & GameActions;

/** Creates a fresh game with the given player names and bear-off rule. */
export function createGame(names: [string, string], now = Date.now(), exactBearOff = false): Game {
  return {
    id: now,
    started: now,
    names: [names[WHITE], names[BLACK]],
    pos: newPosition(),
    phase: "opening",
    turn: WHITE,
    dice: [],
    openDice: [NOT_ROLLED, NOT_ROLLED],
    played: [],
    turnStart: null,
    turns: 0,
    cube: { value: INITIAL_CUBE_VALUE, owner: NO_PLAYER },
    winner: NO_PLAYER,
    result: null,
    recorded: false,
    last: [],
    notes: ["", ""],
    exactBearOff,
  };
}

/** New game with the names and rule options from the settings. */
function newGameFromSettings(): Game {
  const settings = useSettingsStore.getState();

  return createGame(settings.names, Date.now(), settings.exactBearOff);
}

/** Mutable working copy of the store state used inside one action. */
type Draft = GameData;

/** Store fields for one selected checker at `src`, or for no selection. */
function selectionOf(src: MoveFrom | null): Pick<GameData, "selected" | "selectedCount"> {
  return { selected: src, selectedCount: src === null ? 0 : 1 };
}

/** Draft for `game` with no legal sequences and no selection. */
function idleDraft(game: Game): Draft {
  return { game, sequences: [], maxLen: 0, ...selectionOf(null) };
}

/** Clears the sequences and the selection (no moves possible right now). */
function clearMoves(draft: Draft): void {
  draft.sequences = [];
  draft.maxLen = 0;
  Object.assign(draft, selectionOf(null));
}

/** Computes the legal sequences for the current roll from the turn's start position. */
function prepareTurn(draft: Draft): void {
  const { game } = draft;

  if (!game.turnStart) return;

  const sequenceSet = allSequences(
    game.turnStart,
    game.turn,
    game.dice,
    game.exactBearOff === true,
  );
  draft.sequences = sequenceSet.sequences;
  draft.maxLen = sequenceSet.maxLen;
}

/** Pre-selects the bar when a checker must enter from it; otherwise clears the selection. */
function autoSelect(draft: Draft): void {
  Object.assign(draft, selectionOf(null));

  if (draft.game.phase !== "moving" || isComplete(draft.game, draft.maxLen)) return;

  if (movableSources(draft.sequences, draft.game.played).has("bar")) {
    Object.assign(draft, selectionOf("bar"));
  }
}

/** Passes the turn to the opponent, optionally leaving them a note. */
function endTurn(draft: Draft, note?: string): void {
  const { game } = draft;
  game.last = game.played.slice();
  game.turns++;
  game.turn = opponent(game.turn);
  game.phase = "preroll";
  game.dice = [];
  game.played = [];
  clearMoves(draft);
  game.notes = ["", ""];

  if (note) game.notes[game.turn] = note;
}

/** Writes the game to the history once; `finished` false records an abandoned game. */
function recordInHistory(game: Game, finished: boolean): void {
  if (game.recorded) return;

  const result = finished ? game.result : null;
  useHistoryStore.getState().add({
    start: game.started,
    end: Date.now(),
    names: [game.names[WHITE], game.names[BLACK]],
    finished,
    winner: finished ? game.winner : NO_PLAYER,
    winnerName: finished && game.winner !== NO_PLAYER ? game.names[game.winner] : "",
    level: result ? result.level : RESULT_DROPPED,
    how: result ? result.how : "",
    points: result ? result.points : 0,
    cube: game.cube.value,
    turns: game.turns,
    rounds: Math.ceil(game.turns / TURNS_PER_ROUND),
  });
  game.recorded = true;
}

/** Ends the game with `winner`, scores it and records it in the history. */
function finish(draft: Draft, winner: Player, level: ResultLevel, how: FinishHow): void {
  const { game } = draft;
  const score = scoreResult(level, game.cube, useSettingsStore.getState().jacoby);
  game.phase = "over";
  game.winner = winner;
  clearMoves(draft);
  game.dice = [];
  game.result = { level: score.level, how, points: score.points };
  recordInHistory(game, true);
}

/**
 * Starts the move phase after a roll. Without a legal move the roll stays on
 * screen in the `nomove` phase until the roller hands over.
 */
function startMoving(draft: Draft): void {
  const { game } = draft;
  game.phase = "moving";
  game.turnStart = clonePosition(game.pos);
  game.played = [];
  Object.assign(draft, selectionOf(null));
  prepareTurn(draft);

  if (draft.maxLen === 0) {
    game.phase = "nomove";

    return;
  }

  autoSelect(draft);
}

/**
 * Records `player`'s opening die. Once both dice are in, the higher one wins
 * the start; a tie asks both to roll again.
 */
function applyOpeningDieTo(game: Game, player: Player, value: number): void {
  if (game.openDice[WHITE] && game.openDice[BLACK]) game.openDice = [NOT_ROLLED, NOT_ROLLED];
  else if (game.openDice[player]) return;

  game.openDice[player] = value;
  game.notes = ["", ""];
  const [whiteDie, blackDie] = game.openDice;

  if (!whiteDie || !blackDie) return;

  if (whiteDie === blackDie) {
    game.notes = ["Tie — roll again", "Tie — roll again"];

    return;
  }

  const starter: Player = whiteDie > blackDie ? WHITE : BLACK;
  const higherDie = Math.max(whiteDie, blackDie);
  const lowerDie = Math.min(whiteDie, blackDie);
  game.turn = starter;
  game.phase = "preroll";
  game.dice = [];
  game.notes[starter] = `${game.names[starter]} starts with ${higherDie} vs ${lowerDie}`;
  game.notes[opponent(starter)] = `Lost the start with ${lowerDie} vs ${higherDie}`;
}

/** Plays `moves` for the player on turn, then finishes the game, ends the turn or re-selects. */
function playMoves(draft: Draft, moves: readonly Move[]): void {
  const { game } = draft;

  for (const move of moves) {
    game.pos = applyMove(game.pos, game.turn, move).position;
    game.played.push({ from: move.from, to: move.to, die: move.die });
  }

  Object.assign(draft, selectionOf(null));

  if (game.pos.off[game.turn] === CHECKERS_PER_PLAYER) {
    game.turns++;
    finish(draft, game.turn, resultLevel(game.pos, game.turn), "borne off");

    return;
  }

  if (isComplete(game, draft.maxLen)) {
    endTurn(draft, `${game.names[game.turn]} played ${rollText(game.dice)}`);

    return;
  }

  autoSelect(draft);
}

/** Restores a persisted game; resumes the move phase and ends a turn that was already complete. */
export function restoreGame(stored: Game): Draft {
  const draft = idleDraft(structuredClone(stored));

  if (draft.game.phase !== "moving") return draft;

  prepareTurn(draft);

  if (isComplete(draft.game, draft.maxLen)) endTurn(draft);
  else autoSelect(draft);

  return draft;
}

/** Type guard for `readJson`: a valid stored game (null never passes). */
const isStoredGame = (value: unknown): value is Game | null => isGame(value);

/** Loads the saved game, or creates and saves a new one when none is valid. */
function loadDraft(): Draft {
  const stored = readJson<Game | null>(GAME_STORAGE_KEY, isStoredGame, null);

  if (stored) return restoreGame(stored);

  const game = newGameFromSettings();
  writeJson(GAME_STORAGE_KEY, game);

  return idleDraft(game);
}

/** Store fields of a draft. */
function dataOf(draft: Draft): GameData {
  return {
    game: draft.game,
    sequences: draft.sequences,
    maxLen: draft.maxLen,
    selected: draft.selected,
    selectedCount: draft.selectedCount,
  };
}

/** The running game, persisted locally after every change. */
export const useGameStore = create<GameState>()((set, get) => {
  /** Runs `change` on a copy of the state, then persists and publishes the result. */
  const update = (change: (draft: Draft) => void): void => {
    const draft: Draft = { ...dataOf(get()), game: structuredClone(get().game) };
    change(draft);
    writeJson(GAME_STORAGE_KEY, draft.game);
    set(dataOf(draft));
  };

  return {
    ...dataOf(loadDraft()),

    load: () => {
      const draft = loadDraft();
      writeJson(GAME_STORAGE_KEY, draft.game);
      set(dataOf(draft));
    },

    applyOpeningDie: (player, value) =>
      update(({ game }) => {
        if (game.phase === "opening") applyOpeningDieTo(game, player, value);
      }),

    applyRoll: (firstDie, secondDie) =>
      update((draft) => {
        if (draft.game.phase !== "preroll") return;

        draft.game.dice = diceFromRoll(firstDie, secondDie);
        draft.game.openDice = [NOT_ROLLED, NOT_ROLLED];
        draft.game.notes = ["", ""];
        startMoving(draft);
      }),

    select: (src) => set(selectionOf(src)),

    addToSelection: () =>
      set(({ selected, selectedCount }) =>
        selected === null ? {} : { selectedCount: selectedCount + 1 },
      ),

    handOver: () =>
      update((draft) => {
        const { game } = draft;

        if (game.phase === "nomove") {
          endTurn(draft, `${game.names[game.turn]} rolled ${rollText(game.dice)}: no move`);
        }
      }),

    doMoves: (moves) =>
      update((draft) => {
        if (draft.game.phase === "moving") playMoves(draft, moves);
      }),

    offerDouble: () =>
      update(({ game }) => {
        if (game.phase !== "preroll") return;

        game.phase = "offer";
        game.notes = ["", ""];
      }),

    take: () =>
      update(({ game }) => {
        if (game.phase !== "offer") return;

        game.cube = { value: game.cube.value * CUBE_FACTOR, owner: opponent(game.turn) };
        game.phase = "preroll";
        game.notes = ["", ""];
        game.notes[game.turn] = "Double taken — roll";
      }),

    drop: () =>
      update((draft) => {
        if (draft.game.phase === "offer")
          finish(draft, draft.game.turn, RESULT_DROPPED, "double declined");
      }),

    resign: (player) =>
      update((draft) => {
        if (draft.game.phase === "over" || draft.game.phase === "opening") return;

        const winner = opponent(player);
        finish(draft, winner, resultLevel(draft.game.pos, winner), "resigned");
      }),

    startNew: () =>
      update((draft) => {
        const { game } = draft;

        if (game.phase !== "over" && !game.recorded && !isUntouched(game)) {
          recordInHistory(game, false);
        }

        Object.assign(draft, idleDraft(newGameFromSettings()));
      }),

    renamePlayers: (names) =>
      update(({ game }) => {
        if (game.phase !== "over") game.names = [names[WHITE], names[BLACK]];
      }),
  };
});
