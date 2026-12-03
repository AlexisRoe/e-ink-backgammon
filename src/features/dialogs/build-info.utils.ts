/** Build time in the device locale, or the raw value if it cannot be parsed. */
export function formatBuildTime(iso: string): string {
  const builtAt = new Date(iso);

  if (Number.isNaN(builtAt.getTime())) return iso;

  return builtAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** True for a full or short hex git SHA. */
export function isSha(commit: string): boolean {
  return /^[0-9a-f]{7,40}$/.test(commit);
}
