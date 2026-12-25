import { create } from "zustand";
import {
  DEFAULT_NO_MOVE_SECONDS,
  NAME_MAX_LENGTH,
  NO_MOVE_SECONDS,
  type NoMoveSeconds,
} from "@/config/app.config";
import { BLACK, WHITE } from "@/engine/position.utils";
import { isObject, isPair, isStr } from "@/storage/guards.utils";
import { readJson, writeJson } from "@/storage/local-storage.utils";
import { SETTINGS_STORAGE_KEY } from "@/storage/storage.constants";

/** Colour theme of the app. */
export type Theme = "light" | "dark";

/** User preferences. */
export interface SettingsData {
  /** Player names: White, Black. */
  names: [string, string];
  /** Animate dice rolls. */
  anim: boolean;
  /** Play with the doubling cube. */
  cube: boolean;
  /** Jacoby rule: gammons only count once the cube is turned. */
  jacoby: boolean;
  /** Turn Black's side (panel, board labels, dialogs) upside down for face-to-face play. */
  flip: boolean;
  /** Colour theme; light by default. */
  theme: Theme;
  /** Outline the points a selected checker can reach. */
  hints: boolean;
  /** Draw the point numbers around the board. */
  pointNumbers: boolean;
  /** Bear off only with the exact number (applies to new games). */
  exactBearOff: boolean;
  /** Seconds before a roll without legal moves passes the turn; 0 passes it at once. */
  noMoveSeconds: NoMoveSeconds;
}

/** Default settings for a new installation. */
export const DEFAULT_SETTINGS: Readonly<SettingsData> = {
  names: ["White", "Black"],
  anim: true,
  cube: true,
  jacoby: false,
  flip: false,
  theme: "light",
  hints: true,
  pointNumbers: true,
  exactBearOff: false,
  noMoveSeconds: DEFAULT_NO_MOVE_SECONDS,
};

/** Default name per player, used when a name is left empty. */
export const DEFAULT_NAMES: readonly [string, string] = ["White", "Black"];

/**
 * Validates stored settings field by field; missing or invalid fields fall back
 * to their defaults so a new field never resets the others.
 */
export function sanitizeSettings(value: unknown): SettingsData {
  const stored = isObject(value) ? value : {};
  /** The stored flag `key` if it is a boolean, else its default. */
  const flag = (key: keyof SettingsData) => {
    const storedFlag = stored[key];

    return typeof storedFlag === "boolean" ? storedFlag : (DEFAULT_SETTINGS[key] as boolean);
  };
  const names = isPair(stored.names, (name): name is string => isStr(name, NAME_MAX_LENGTH))
    ? stored.names
    : DEFAULT_SETTINGS.names;

  return {
    names: [names[WHITE] || DEFAULT_NAMES[WHITE], names[BLACK] || DEFAULT_NAMES[BLACK]],
    anim: flag("anim"),
    cube: flag("cube"),
    jacoby: flag("jacoby"),
    flip: flag("flip"),
    theme: stored.theme === "dark" ? "dark" : "light",
    hints: flag("hints"),
    pointNumbers: flag("pointNumbers"),
    exactBearOff: flag("exactBearOff"),
    noMoveSeconds:
      NO_MOVE_SECONDS.find((seconds) => seconds === stored.noMoveSeconds) ??
      DEFAULT_SETTINGS.noMoveSeconds,
  };
}

/** Settings plus their actions. */
export interface SettingsState extends SettingsData {
  /** Replaces all settings and persists them. */
  save: (data: SettingsData) => void;
}

/** Accepts any stored value; `sanitizeSettings` validates it afterwards. */
const isAnything = (_value: unknown): _value is unknown => true;

/** Loads the settings from localStorage. */
export function loadSettings(): SettingsData {
  return sanitizeSettings(readJson(SETTINGS_STORAGE_KEY, isAnything, null));
}

/** User settings, persisted locally. */
export const useSettingsStore = create<SettingsState>()((set) => ({
  ...loadSettings(),
  save: (data) => {
    const clean = sanitizeSettings(data);
    writeJson(SETTINGS_STORAGE_KEY, clean);
    set(clean);
  },
}));
