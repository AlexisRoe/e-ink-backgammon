import { DIE_FACES } from "@/engine/backgammon.constants";

/** Values of one random byte. */
const BYTE_VALUES = 256;

/** Largest multiple of 6 that fits into a byte (252); bytes from here up are rejected to avoid modulo bias. */
const LIMIT = BYTE_VALUES - (BYTE_VALUES % DIE_FACES);

/**
 * Fair die value 1–6 from the browser's cryptographic random generator.
 * Each face has exactly the same probability (rejection sampling).
 */
export function rollDie(): number {
  const buffer = new Uint8Array(1);

  for (;;) {
    crypto.getRandomValues(buffer);
    const randomByte = buffer[0] ?? LIMIT;

    if (randomByte < LIMIT) return 1 + (randomByte % DIE_FACES);
  }
}
