/** Largest multiple of 6 that fits into a byte; bytes from here up are rejected to avoid modulo bias. */
const LIMIT = 252;

/**
 * Fair die value 1–6 from the browser's cryptographic random generator.
 * Each face has exactly the same probability (rejection sampling).
 */
export function rollDie(): number {
  const buf = new Uint8Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    const b = buf[0] ?? LIMIT;
    if (b < LIMIT) return 1 + (b % 6);
  }
}
