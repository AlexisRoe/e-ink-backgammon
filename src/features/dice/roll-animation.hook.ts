import { useCallback, useEffect, useRef, useState } from "react";
import { ROLL_FRAME_MS, ROLL_SETTLE_MS } from "@/config/app.config";
import type { Player } from "@/engine/backgammon.types";
import { rollDie } from "./random-die.utils";

/** One die face in an animation frame. */
export interface FrameDie {
  value: number;
  rot: number;
  dx: number;
  dy: number;
}

/** Dice currently shown per animating player. */
export type RollFrames = Partial<Record<Player, FrameDie[]>>;

const TILTS = [-24, 18, -12, 22, -6, 0];
const HOPS = [-6, 4, -3, 5, -2, 0];

/** Builds frame `f` of the roll animation; the last frame shows the final values upright. */
export function rollFrame(
  f: number,
  counts: readonly number[],
  finals: readonly (readonly number[])[],
  rnd: () => number = rollDie,
): FrameDie[][] {
  const last = f === TILTS.length - 1;
  return counts.map((count, wi) => {
    const dice: FrameDie[] = [];
    for (let i = 0; i < count; i++) {
      dice.push({
        value: last ? (finals[wi]?.[i] ?? 1) : rnd(),
        rot: last ? 0 : (TILTS[(f + i * 2) % TILTS.length] ?? 0),
        dx: last ? 0 : (HOPS[(f + i) % 6] ?? 0),
        dy: last ? 0 : (HOPS[(f + i + 3) % 6] ?? 0),
      });
    }
    return dice;
  });
}

/** Number of frames of a roll animation. */
export const ROLL_FRAMES = TILTS.length;

/** State and trigger of the e-ink friendly dice roll animation. */
export interface RollAnimation {
  animating: boolean;
  frames: RollFrames;
  /**
   * Plays a handful of hard-cut frames (no fades) for the players in `who`,
   * then calls `done`. Without animation `done` runs at once. Ignored while
   * an animation is already running.
   */
  play: (
    who: readonly Player[],
    counts: readonly number[],
    finals: readonly (readonly number[])[],
    done: () => void,
  ) => void;
}

/** Dice roll animation: dice jump and tilt, then settle upright. */
export function useRollAnimation(enabled: boolean): RollAnimation {
  const [animating, setAnimating] = useState(false);
  const [frames, setFrames] = useState<RollFrames>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const running = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  const play = useCallback<RollAnimation["play"]>(
    (who, counts, finals, done) => {
      if (running.current) return;
      if (!enabled) {
        done();
        return;
      }
      running.current = true;
      setAnimating(true);
      let f = 0;
      const frame = () => {
        const dice = rollFrame(f, counts, finals);
        const next: RollFrames = {};
        who.forEach((p, wi) => {
          next[p] = dice[wi] ?? [];
        });
        setFrames(next);
        f++;
        if (f < ROLL_FRAMES) timer.current = setTimeout(frame, ROLL_FRAME_MS);
        else {
          timer.current = setTimeout(() => {
            running.current = false;
            setAnimating(false);
            setFrames({});
            done();
          }, ROLL_SETTLE_MS);
        }
      };
      frame();
    },
    [enabled],
  );

  return { animating, frames, play };
}
