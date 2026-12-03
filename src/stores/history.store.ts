import { create } from "zustand";
import type { FinishHow, ResultLevel } from "@/engine/game.types";
import { isInt, isNum, isObject, isPair, isStr } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { HISTORY_STORAGE_KEY } from "@/storage/storage.constants";

/** One finished or abandoned game in the history. */
export interface HistoryEntry {
  /** Running number, starting at 1. */
  n: number;
  /** Start time in ms since the epoch. */
  start: number;
  /** End time in ms since the epoch. */
  end: number;
  /** Player names, White first. */
  names: [string, string];
  /** False for an abandoned game. */
  finished: boolean;
  /** Winning colour, or -1 when abandoned. */
  winner: 0 | 1 | -1;
  /** Winner's name at the end of the game ("" when abandoned). */
  winnerName: string;
  /** Result level (0 when abandoned or the double was dropped). */
  level: ResultLevel;
  /** How the game ended ("" when abandoned). */
  how: FinishHow | "";
  /** Points won. */
  points: number;
  /** Final cube value. */
  cube: number;
  /** Turns played. */
  turns: number;
  /** Rounds played (two turns each, rounded up). */
  rounds: number;
}

/** True for a structurally valid history entry. */
export function isHistoryEntry(value: unknown): value is HistoryEntry {
  return (
    isObject(value) &&
    isInt(value.n, 1, Number.MAX_SAFE_INTEGER) &&
    isNum(value.start) &&
    isNum(value.end) &&
    isPair(value.names, (name): name is string => isStr(name, 50)) &&
    typeof value.finished === "boolean" &&
    (value.winner === -1 || value.winner === 0 || value.winner === 1) &&
    isStr(value.winnerName, 50) &&
    isInt(value.level, 0, 3) &&
    (value.how === "" ||
      value.how === "borne off" ||
      value.how === "resigned" ||
      value.how === "double declined") &&
    isInt(value.points, 0, 192) &&
    isInt(value.cube, 1, 64) &&
    isInt(value.turns, 0, 100000) &&
    isInt(value.rounds, 0, 100000)
  );
}

/** Keeps the valid entries of stored history data. */
export function sanitizeHistory(value: unknown): HistoryEntry[] {
  return Array.isArray(value) ? value.filter(isHistoryEntry) : [];
}

/** Accepts any stored value; `sanitizeHistory` filters it afterwards. */
const isAnything = (_value: unknown): _value is unknown => true;

/** Data of a new entry; the running number is assigned by the store. */
export type NewHistoryEntry = Omit<HistoryEntry, "n">;

/** History plus its actions. */
export interface HistoryState {
  /** Recorded games, oldest first. */
  entries: HistoryEntry[];
  /** Appends an entry with the next running number. */
  add: (entry: NewHistoryEntry) => void;
  /** Removes every entry. */
  clear: () => void;
}

/** Per-player totals over all finished games. */
export interface PlayerTotal {
  /** Winner name. */
  name: string;
  /** Games won. */
  wins: number;
  /** Points won. */
  points: number;
}

/** Wins and points per winner name, in order of first appearance. */
export function totalsByWinner(entries: readonly HistoryEntry[]): PlayerTotal[] {
  const totals = new Map<string, PlayerTotal>();

  for (const entry of entries) {
    if (!entry.finished) continue;

    const total = totals.get(entry.winnerName) ?? { name: entry.winnerName, wins: 0, points: 0 };
    total.wins++;
    total.points += entry.points;
    totals.set(entry.winnerName, total);
  }

  return [...totals.values()];
}

/** Completed games and wins per colour (0 White, 1 Black). */
export interface WinStats {
  /** Finished games. */
  completed: number;
  /** Wins of White and Black. */
  wins: [number, number];
}

/** Counts completed games and wins by colour; abandoned games are ignored. */
export function winStats(entries: readonly HistoryEntry[]): WinStats {
  const stats: WinStats = { completed: 0, wins: [0, 0] };

  for (const entry of entries) {
    if (!entry.finished) continue;

    stats.completed++;

    if (entry.winner !== -1) stats.wins[entry.winner]++;
  }

  return stats;
}

/** Game history, persisted locally. */
export const useHistoryStore = create<HistoryState>()((set, get) => ({
  entries: sanitizeHistory(readJson(HISTORY_STORAGE_KEY, isAnything, [])),
  add: (entry) => {
    const previous = get().entries;
    const lastEntry = previous[previous.length - 1];
    const entries = [...previous, { n: lastEntry ? lastEntry.n + 1 : 1, ...entry }];
    writeJson(HISTORY_STORAGE_KEY, entries);
    set({ entries });
  },
  clear: () => {
    writeJson(HISTORY_STORAGE_KEY, []);
    set({ entries: [] });
  },
}));
