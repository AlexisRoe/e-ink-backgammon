import { useEffect, useState } from "react";
import { COUNTDOWN_TICK_MS, NO_MOVE_COUNTDOWN_S } from "@/config/app.config";

/**
 * Counts down from {@link NO_MOVE_COUNTDOWN_S} while `active` and calls
 * `onDone` once at zero. A new `turnKey` starts a fresh countdown; returns the
 * seconds left.
 */
export function useNoMoveCountdown(active: boolean, turnKey: string, onDone: () => void): number {
  const [secondsLeft, setSecondsLeft] = useState(NO_MOVE_COUNTDOWN_S);

  // biome-ignore lint/correctness/useExhaustiveDependencies: restart only for a new turn
  useEffect(() => {
    setSecondsLeft(NO_MOVE_COUNTDOWN_S);

    if (!active) return;

    let remaining = NO_MOVE_COUNTDOWN_S;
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
