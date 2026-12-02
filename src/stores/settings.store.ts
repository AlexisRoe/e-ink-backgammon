import { create } from "zustand";
import { NAME_MAX_LENGTH } from "@/config/app.config";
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
  /** Turn Black's panel upside down for face-to-face play. */
  flip: boolean;
  /** Colour theme; light by default. */
  theme: Theme;
  /** Outline the points a selected checker can reach. */
  hints: boolean;
  /** Bear off only with the exact number (applies to new games). */
  exactBearOff: boolean;
  /** Always use the landscape layout, even on a portrait screen. */
  landscape: boolean;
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
  exactBearOff: false,
  landscape: false,
};

/** Default name per player, used when a name is left empty. */
export const DEFAULT_NAMES: readonly [string, string] = ["White", "Black"];

/**
 * Validates stored settings field by field; missing or invalid fields fall back
 * to their defaults so a new field never resets the others.
 */
export function sanitizeSettings(v: unknown): SettingsData {
  const s = isObject(v) ? v : {};
  const bool = (x: unknown, d: boolean) => (typeof x === "boolean" ? x : d);
  const names = isPair(s.names, (x): x is string => isStr(x, NAME_MAX_LENGTH))
    ? s.names
    : DEFAULT_SETTINGS.names;
  return {
    names: [names[0] || DEFAULT_NAMES[0], names[1] || DEFAULT_NAMES[1]],
    anim: bool(s.anim, DEFAULT_SETTINGS.anim),
    cube: bool(s.cube, DEFAULT_SETTINGS.cube),
    jacoby: bool(s.jacoby, DEFAULT_SETTINGS.jacoby),
    flip: bool(s.flip, DEFAULT_SETTINGS.flip),
    theme: s.theme === "dark" ? "dark" : "light",
    hints: bool(s.hints, DEFAULT_SETTINGS.hints),
    exactBearOff: bool(s.exactBearOff, DEFAULT_SETTINGS.exactBearOff),
    landscape: bool(s.landscape, DEFAULT_SETTINGS.landscape),
  };
}

/** Settings plus their actions. */
export interface SettingsState extends SettingsData {
  /** Replaces all settings and persists them. */
  save: (data: SettingsData) => void;
}

const isAnything = (_v: unknown): _v is unknown => true;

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
