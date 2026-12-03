/**
 * Reads JSON from localStorage. Returns `fallback` when the key is missing,
 * unreadable or fails `isValid`; stored data is treated as untrusted.
 */
export function readJson<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);

    if (!raw) return fallback;

    const value: unknown = JSON.parse(raw);

    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Writes JSON to localStorage; ignores quota and privacy-mode errors. */
export function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable: the app keeps working for this session.
  }
}
