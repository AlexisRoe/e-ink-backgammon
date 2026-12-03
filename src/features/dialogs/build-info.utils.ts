/** Build time in the device locale, or the raw value if it cannot be parsed. */
export function formatBuildTime(iso: string): string {
  const builtAt = new Date(iso);

  if (Number.isNaN(builtAt.getTime())) return iso;

  return builtAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Length of an abbreviated git SHA, as git shows it. */
export const SHORT_SHA_LENGTH = 7;

/** Length of a full git SHA-1. */
const FULL_SHA_LENGTH = 40;

/** Matches a full or abbreviated lowercase hex git SHA. */
const SHA_PATTERN = new RegExp(`^[0-9a-f]{${SHORT_SHA_LENGTH},${FULL_SHA_LENGTH}}$`);

/** True for a full or short hex git SHA. */
export function isSha(commit: string): boolean {
  return SHA_PATTERN.test(commit);
}
