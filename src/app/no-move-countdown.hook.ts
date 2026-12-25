import { useLayoutEffect, useState } from "react";
import { COUNTDOWN_TICK_MS } from "@/config/app.config";

/**
 * Counts down from `seconds` while `active` and calls `onDone` once at zero.
 * With 0 seconds `onDone` runs before the browser paints, so the no-move panel
 * never shows. A new `turnKey` starts a fresh countdown; a running one keeps
 * its length when `seconds` changes. Returns the seconds left.
 */
export function useNoMoveCountdown(
  seconds: number,
  active: boolean,
  turnKey: string,
  onDone: () => void,
): number {
  const [secondsLeft, setSecondsLeft] = useState(seconds);

  // biome-ignore lint/correctness/useExhaustiveDependencies: restart only for a new turn
  useLayoutEffect(() => {
    if (!active) return;

    setSecondsLeft(seconds);

    if (seconds === 0) {
      onDone();

      return;
    }

    let remaining = seconds;
    const timer = setInterval(() => {
      remaining--;
      setSecondsLeft(remaining);

      if (remaining > 0) return;

      clearInterval(timer);
      onDone();
    }, COUNTDOWN_TICK_MS);

    return () => clearInterval(timer);
  }, [active, turnKey]);

  return secondsLeft;
}
