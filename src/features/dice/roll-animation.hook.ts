import { useCallback, useEffect, useRef, useState } from "react";
import { ROLL_FRAME_MS, ROLL_SETTLE_MS } from "@/config/app.config";
import type { Player } from "@/engine/backgammon.types";
import { rollDie } from "./random-die.utils";

/** One die face in an animation frame. */
export interface FrameDie {
  /** Face shown in this frame. */
  value: number;
  /** Tilt in degrees. */
  rotation: number;
  /** Horizontal hop. */
  offsetX: number;
  /** Vertical hop. */
  offsetY: number;
}

/** Dice currently shown per animating player. */
export type RollFrames = Partial<Record<Player, FrameDie[]>>;

/** Tilt per frame in degrees; the frame count follows from its length. */
const TILTS = [-24, 18, -12, 22, -6, 0];
/** Hop offsets per frame. */
const HOPS = [-6, 4, -3, 5, -2, 0];

/** Frames between the tilts of neighbouring dice, so they never tilt alike. */
const TILT_STEP_PER_DIE = 2;

/** Frames between a die's horizontal and vertical hop, so it moves diagonally. */
const VERTICAL_HOP_SHIFT = 3;

/**
 * Builds frame `frameIndex` of the roll animation: per rolling player
 * `counts[n]` dice, ending on `finals[n]`. The last frame shows the final
 * values upright.
 */
export function rollFrame(
  frameIndex: number,
  counts: readonly number[],
  finals: readonly (readonly number[])[],
  randomFace: () => number = rollDie,
): FrameDie[][] {
  const lastFrame = frameIndex === TILTS.length - 1;

  return counts.map((count, playerIndex) =>
    Array.from({ length: count }, (_, i) =>
      lastFrame
        ? { value: finals[playerIndex]?.[i] ?? 1, rotation: 0, offsetX: 0, offsetY: 0 }
        : {
            value: randomFace(),
            rotation: TILTS[(frameIndex + i * TILT_STEP_PER_DIE) % TILTS.length] ?? 0,
            offsetX: HOPS[(frameIndex + i) % HOPS.length] ?? 0,
            offsetY: HOPS[(frameIndex + i + VERTICAL_HOP_SHIFT) % HOPS.length] ?? 0,
          },
    ),
  );
}

/** Number of frames of a roll animation. */
export const ROLL_FRAMES = TILTS.length;

/** State and trigger of the e-ink friendly dice roll animation. */
export interface RollAnimation {
  /** An animation is running. */
  animating: boolean;
  /** Dice of the current frame per animating player. */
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
  const frameTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const running = useRef(false);

  useEffect(() => () => clearTimeout(frameTimer.current), []);

  const play = useCallback<RollAnimation["play"]>(
    (who, counts, finals, done) => {
      if (running.current) return;

      if (!enabled) {
        done();

        return;
      }

      running.current = true;
      setAnimating(true);
      let frameIndex = 0;
      /** Shows the next frame, then schedules the following one or the end. */
      const showFrame = () => {
        const dice = rollFrame(frameIndex, counts, finals);
        const nextFrames: RollFrames = {};
        who.forEach((player, playerIndex) => {
          nextFrames[player] = dice[playerIndex] ?? [];
        });
        setFrames(nextFrames);
        frameIndex++;

        if (frameIndex < ROLL_FRAMES) frameTimer.current = setTimeout(showFrame, ROLL_FRAME_MS);
        else {
          frameTimer.current = setTimeout(() => {
            running.current = false;
            setAnimating(false);
            setFrames({});
            done();
          }, ROLL_SETTLE_MS);
        }
      };
      showFrame();
    },
    [enabled],
  );

  return { animating, frames, play };
}
