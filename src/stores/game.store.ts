import { create } from "zustand";
import type { Move, MoveFrom, Player } from "@/engine/backgammon.types";
import type { FinishHow, Game, ResultLevel } from "@/engine/game.types";
import { allSequences, applyMove, resultLevel } from "@/engine/moves.utils";
import { clonePos, newPosition, opponent, WHITE } from "@/engine/position.utils";
import {
  diceFromRoll,
  isComplete,
  isUntouched,
  rollText,
  scoreResult,
  sources,
} from "@/engine/turn.utils";
import { isGame } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { GAME_STORAGE_KEY } from "@/storage/storage.constants";
import { useHistoryStore } from "./history.store";
import { useSettingsStore } from "./settings.store";

/** Game state, the legal sequences of the current roll and the selected checker. */
export interface GameData {
  game: Game;
  /** All maximal legal sequences of the current roll (empty outside the move phase). */
  seqs: Move[][];
  /** Number of moves each sequence has. */
  maxLen: number;
  /** Location of the selected checker, or null. Not persisted. */
  sel: MoveFrom | null;
}

interface GameActions {
  /**
   * Applies player `p`'s opening die. When both have rolled, the higher die
   * starts and rolls again; a tie must be re-rolled by both.
   */
  applyOpeningDie: (p: Player, value: number) => void;
  /** Applies a regular roll of the player on turn. */
  applyRoll: (a: number, b: number) => void;
  /** Selects a checker location, or clears the selection with null. */
  select: (src: MoveFrom | null) => void;
  /** Plays moves for the player on turn; ends the turn when all playable dice are used. */
  doMoves: (moves: readonly Move[]) => void;
  /** The player on turn offers a double. */
  offerDouble: () => void;
  /** The opponent takes the double. */
  take: () => void;
  /** The opponent drops the double and loses the current stake. */
  drop: () => void;
  /** Player `p` resigns. */
  resign: (p: Player) => void;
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
    names: [names[0], names[1]],
    pos: newPosition(),
    phase: "opening",
    turn: WHITE,
    dice: [],
    openDice: [0, 0],
    played: [],
    turnStart: null,
    turns: 0,
    cube: { value: 1, owner: -1 },
    winner: -1,
    result: null,
    recorded: false,
    last: [],
    notes: ["", ""],
    exactBearOff,
  };
}

/** New game with the names and rule options from the settings. */
function newGameFromSettings(): Game {
  const st = useSettingsStore.getState();
  return createGame(st.names, Date.now(), st.exactBearOff);
}

/** Mutable working copy used inside one action. */
interface Draft {
  g: Game;
  seqs: Move[][];
  maxLen: number;
  sel: MoveFrom | null;
}

function prepareTurn(d: Draft): void {
  if (!d.g.turnStart) return;
  const r = allSequences(d.g.turnStart, d.g.turn, d.g.dice, d.g.exactBearOff === true);
  d.seqs = r.seqs;
  d.maxLen = r.maxLen;
}

function autoSelect(d: Draft): void {
  d.sel = null;
  if (d.g.phase !== "moving" || isComplete(d.g, d.maxLen)) return;
  if (sources(d.seqs, d.g.played).has("bar")) d.sel = "bar";
}

function endTurn(d: Draft, note?: string): void {
  const g = d.g;
  g.last = g.played.slice();
  g.turns++;
  g.turn = opponent(g.turn);
  g.phase = "preroll";
  g.dice = [];
  g.played = [];
  d.sel = null;
  d.seqs = [];
  d.maxLen = 0;
  g.notes = ["", ""];
  if (note) g.notes[g.turn] = note;
}

function record(g: Game, finished: boolean): void {
  if (g.recorded) return;
  const result = finished ? g.result : null;
  useHistoryStore.getState().add({
    start: g.started,
    end: Date.now(),
    names: [g.names[0], g.names[1]],
    finished,
    winner: finished ? g.winner : -1,
    winnerName: finished && g.winner !== -1 ? g.names[g.winner] : "",
    level: result ? result.level : 0,
    how: result ? result.how : "",
    points: result ? result.points : 0,
    cube: g.cube.value,
    turns: g.turns,
    rounds: Math.ceil(g.turns / 2),
  });
  g.recorded = true;
}

function finish(d: Draft, winner: Player, level: ResultLevel, how: FinishHow): void {
  const g = d.g;
  const score = scoreResult(level, g.cube, useSettingsStore.getState().jacoby);
  g.phase = "over";
  g.winner = winner;
  d.sel = null;
  d.seqs = [];
  d.maxLen = 0;
  g.dice = [];
  g.result = { level: score.level, how, points: score.points };
  record(g, true);
}

function startMoving(d: Draft): void {
  const g = d.g;
  g.phase = "moving";
  g.turnStart = clonePos(g.pos);
  g.played = [];
  d.sel = null;
  prepareTurn(d);
  if (d.maxLen === 0) {
    endTurn(d, `${g.names[g.turn]} rolled ${rollText(g.dice)}: no move`);
    return;
  }
  autoSelect(d);
}

/** Restores a persisted game; resumes the move phase and ends a turn that was already complete. */
export function restoreGame(stored: Game): Draft {
  const d: Draft = { g: structuredClone(stored), seqs: [], maxLen: 0, sel: null };
  if (d.g.phase === "moving") {
    prepareTurn(d);
    if (isComplete(d.g, d.maxLen)) endTurn(d);
    else autoSelect(d);
  }
  return d;
}

function loadDraft(): Draft {
  const stored = readJson<Game | null>(GAME_STORAGE_KEY, (v): v is Game | null => isGame(v), null);
  if (stored) return restoreGame(stored);
  const g = newGameFromSettings();
  writeJson(GAME_STORAGE_KEY, g);
  return { g, seqs: [], maxLen: 0, sel: null };
}

/** The running game, persisted locally after every change. */
export const useGameStore = create<GameState>()((set, get) => {
  /** Runs `fn` on a copy of the state, then persists and publishes the result. */
  const update = (fn: (d: Draft) => void, persist = true): void => {
    const s = get();
    const d: Draft = { g: structuredClone(s.game), seqs: s.seqs, maxLen: s.maxLen, sel: s.sel };
    fn(d);
    if (persist) writeJson(GAME_STORAGE_KEY, d.g);
    set({ game: d.g, seqs: d.seqs, maxLen: d.maxLen, sel: d.sel });
  };
  const initial = loadDraft();

  return {
    game: initial.g,
    seqs: initial.seqs,
    maxLen: initial.maxLen,
    sel: initial.sel,

    load: () => {
      const d = loadDraft();
      writeJson(GAME_STORAGE_KEY, d.g);
      set({ game: d.g, seqs: d.seqs, maxLen: d.maxLen, sel: d.sel });
    },

    applyOpeningDie: (p, value) =>
      update((d) => {
        const g = d.g;
        if (g.phase !== "opening") return;
        if (g.openDice[0] && g.openDice[1]) g.openDice = [0, 0];
        else if (g.openDice[p]) return;
        g.openDice[p] = value;
        g.notes = ["", ""];
        const [a, b] = g.openDice;
        if (!a || !b) return;
        if (a === b) {
          g.notes = ["Tie — roll again", "Tie — roll again"];
          return;
        }
        const w: Player = a > b ? 0 : 1;
        const hi = Math.max(a, b);
        const lo = Math.min(a, b);
        g.turn = w;
        g.phase = "preroll";
        g.dice = [];
        g.notes[w] = `${g.names[w]} starts with ${hi} vs ${lo}`;
        g.notes[opponent(w)] = `Lost the start with ${lo} vs ${hi}`;
      }),

    applyRoll: (a, b) =>
      update((d) => {
        if (d.g.phase !== "preroll") return;
        d.g.dice = diceFromRoll(a, b);
        d.g.openDice = [0, 0];
        d.g.notes = ["", ""];
        startMoving(d);
      }),

    select: (src) => set({ sel: src }),

    doMoves: (moves) =>
      update((d) => {
        const g = d.g;
        if (g.phase !== "moving") return;
        for (const m of moves) {
          g.pos = applyMove(g.pos, g.turn, m).s;
          g.played.push({ from: m.from, to: m.to, die: m.die });
        }
        d.sel = null;
        if (g.pos.off[g.turn] === 15) {
          g.turns++;
          finish(d, g.turn, resultLevel(g.pos, g.turn), "borne off");
          return;
        }
        if (isComplete(g, d.maxLen)) {
          endTurn(d, `${g.names[g.turn]} played ${rollText(g.dice)}`);
          return;
        }
        autoSelect(d);
      }),

    offerDouble: () =>
      update((d) => {
        if (d.g.phase !== "preroll") return;
        d.g.phase = "offer";
        d.g.notes = ["", ""];
      }),

    take: () =>
      update((d) => {
        const g = d.g;
        if (g.phase !== "offer") return;
        g.cube = { value: g.cube.value * 2, owner: opponent(g.turn) };
        g.phase = "preroll";
        g.notes = ["", ""];
        g.notes[g.turn] = "Double taken — roll";
      }),

    drop: () =>
      update((d) => {
        if (d.g.phase !== "offer") return;
        finish(d, d.g.turn, 0, "double declined");
      }),

    resign: (p) =>
      update((d) => {
        if (d.g.phase === "over" || d.g.phase === "opening") return;
        const w = opponent(p);
        finish(d, w, resultLevel(d.g.pos, w), "resigned");
      }),

    startNew: () =>
      update((d) => {
        const g = d.g;
        if (g.phase !== "over" && !g.recorded && !isUntouched(g)) {
          record(g, false);
        }
        d.g = newGameFromSettings();
        d.seqs = [];
        d.maxLen = 0;
        d.sel = null;
      }),

    renamePlayers: (names) =>
      update((d) => {
        if (d.g.phase !== "over") d.g.names = [names[0], names[1]];
      }),
  };
});
