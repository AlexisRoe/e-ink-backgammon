import { create } from "zustand";
import type { FinishHow, ResultLevel } from "@/engine/game.types";
import { isInt, isNum, isObject, isPair, isStr } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { HISTORY_STORAGE_KEY } from "@/storage/storage.constants";

/** One finished or abandoned game in the history. */
export interface HistoryEntry {
  n: number;
  start: number;
  end: number;
  names: [string, string];
  finished: boolean;
  winner: 0 | 1 | -1;
  winnerName: string;
  level: ResultLevel;
  how: FinishHow | "";
  points: number;
  cube: number;
  turns: number;
  rounds: number;
}

/** True for a structurally valid history entry. */
export function isHistoryEntry(v: unknown): v is HistoryEntry {
  return (
    isObject(v) &&
    isInt(v.n, 1, Number.MAX_SAFE_INTEGER) &&
    isNum(v.start) &&
    isNum(v.end) &&
    isPair(v.names, (x): x is string => isStr(x, 50)) &&
    typeof v.finished === "boolean" &&
    (v.winner === -1 || v.winner === 0 || v.winner === 1) &&
    isStr(v.winnerName, 50) &&
    isInt(v.level, 0, 3) &&
    (v.how === "" ||
      v.how === "borne off" ||
      v.how === "resigned" ||
      v.how === "double declined") &&
    isInt(v.points, 0, 192) &&
    isInt(v.cube, 1, 64) &&
    isInt(v.turns, 0, 100000) &&
    isInt(v.rounds, 0, 100000)
  );
}

/** Keeps the valid entries of stored history data. */
export function sanitizeHistory(v: unknown): HistoryEntry[] {
  return Array.isArray(v) ? v.filter(isHistoryEntry) : [];
}

const isAnything = (_v: unknown): _v is unknown => true;

/** Data of a new entry; the running number is assigned by the store. */
export type NewHistoryEntry = Omit<HistoryEntry, "n">;

/** History plus its actions. */
export interface HistoryState {
  entries: HistoryEntry[];
  /** Appends an entry with the next running number. */
  add: (entry: NewHistoryEntry) => void;
  /** Removes every entry. */
  clear: () => void;
}

/** Per-player totals over all finished games. */
export interface PlayerTotal {
  name: string;
  wins: number;
  points: number;
}

/** Wins and points per winner name, in order of first appearance. */
export function totalsByWinner(entries: readonly HistoryEntry[]): PlayerTotal[] {
  const map = new Map<string, PlayerTotal>();
  for (const e of entries) {
    if (!e.finished) continue;
    const t = map.get(e.winnerName) ?? { name: e.winnerName, wins: 0, points: 0 };
    t.wins++;
    t.points += e.points;
    map.set(e.winnerName, t);
  }
  return [...map.values()];
}

/** Completed games and wins per colour (0 White, 1 Black). */
export interface WinStats {
  completed: number;
  wins: [number, number];
}

/** Counts completed games and wins by colour; abandoned games are ignored. */
export function winStats(entries: readonly HistoryEntry[]): WinStats {
  const stats: WinStats = { completed: 0, wins: [0, 0] };
  for (const e of entries) {
    if (!e.finished) continue;
    stats.completed++;
    if (e.winner !== -1) stats.wins[e.winner]++;
  }
  return stats;
}

/** Game history, persisted locally. */
export const useHistoryStore = create<HistoryState>()((set, get) => ({
  entries: sanitizeHistory(readJson(HISTORY_STORAGE_KEY, isAnything, [])),
  add: (entry) => {
    const prev = get().entries;
    const last = prev[prev.length - 1];
    const entries = [...prev, { n: last ? last.n + 1 : 1, ...entry }];
    writeJson(HISTORY_STORAGE_KEY, entries);
    set({ entries });
  },
  clear: () => {
    writeJson(HISTORY_STORAGE_KEY, []);
    set({ entries: [] });
  },
}));
