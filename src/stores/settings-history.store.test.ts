import { HISTORY_STORAGE_KEY, SETTINGS_STORAGE_KEY } from "@/storage/storage.constants";
import { sanitizeHistory, totalsByWinner, useHistoryStore, winStats } from "./history.store";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  sanitizeSettings,
  useSettingsStore,
} from "./settings.store";

describe("settings", () => {
  it("defaults to the light theme", () => {
    expect(DEFAULT_SETTINGS.theme).toBe("light");
    expect(loadSettings().theme).toBe("light");
  });

  it("keeps valid fields and repairs invalid ones", () => {
    const s = sanitizeSettings({ names: ["", "Bo"], anim: "yes", theme: "dark", jacoby: true });
    expect(s).toEqual({ ...DEFAULT_SETTINGS, names: ["White", "Bo"], theme: "dark", jacoby: true });
    expect(sanitizeSettings({ theme: "neon" }).theme).toBe("light");
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("shows hints and uses the standard bear-off by default", () => {
    expect(DEFAULT_SETTINGS.hints).toBe(true);
    expect(DEFAULT_SETTINGS.exactBearOff).toBe(false);
    expect(DEFAULT_SETTINGS.landscape).toBe(false);
    expect(sanitizeSettings({ landscape: true }).landscape).toBe(true);
    expect(sanitizeSettings({ landscape: "yes" }).landscape).toBe(false);
    expect(sanitizeSettings({ hints: false, exactBearOff: true })).toMatchObject({
      hints: false,
      exactBearOff: true,
    });
    expect(sanitizeSettings({ hints: "no", exactBearOff: 1 })).toMatchObject({
      hints: true,
      exactBearOff: false,
    });
  });

  it("persists saved settings", () => {
    useSettingsStore.getState().save({ ...DEFAULT_SETTINGS, theme: "dark", names: ["A", "B"] });
    expect(useSettingsStore.getState().theme).toBe("dark");
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}")).toMatchObject({
      theme: "dark",
      names: ["A", "B"],
    });
    expect(loadSettings().names).toEqual(["A", "B"]);
  });
});

describe("history", () => {
  const entry = {
    start: 1,
    end: 2,
    names: ["A", "B"] as [string, string],
    finished: true,
    winner: 0 as const,
    winnerName: "A",
    level: 1 as const,
    how: "borne off" as const,
    points: 2,
    cube: 2,
    turns: 10,
    rounds: 5,
  };

  it("numbers entries and persists them", () => {
    useHistoryStore.getState().add(entry);
    useHistoryStore.getState().add({ ...entry, winnerName: "B", winner: 1 });
    const e = useHistoryStore.getState().entries;
    expect(e.map((x) => x.n)).toEqual([1, 2]);
    expect(JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) ?? "[]")).toHaveLength(2);
    useHistoryStore.getState().clear();
    expect(useHistoryStore.getState().entries).toEqual([]);
  });

  it("drops invalid entries", () => {
    expect(sanitizeHistory([{ ...entry, n: 1 }, { n: "x" }, null])).toHaveLength(1);
    expect(sanitizeHistory("nope")).toEqual([]);
  });

  it("sums wins and points per winner", () => {
    const list = [
      { ...entry, n: 1 },
      { ...entry, n: 2, points: 3 },
      { ...entry, n: 3, finished: false, winnerName: "" },
    ];
    expect(totalsByWinner(list)).toEqual([{ name: "A", wins: 2, points: 5 }]);
  });

  it("counts completed games and wins per colour", () => {
    const list = [
      { ...entry, n: 1 },
      { ...entry, n: 2, winner: 1 as const, winnerName: "Renamed" },
      { ...entry, n: 3, winner: 1 as const },
      { ...entry, n: 4, finished: false, winner: -1 as const, winnerName: "" },
    ];
    expect(winStats(list)).toEqual({ completed: 3, wins: [1, 2] });
    expect(winStats([])).toEqual({ completed: 0, wins: [0, 0] });
  });
});
