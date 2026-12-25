import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { BLACK_CHECKER, CHIP_RING, INK, WHITE_CHECKER } from "@/styles/theme.constants";

/** Small checker chip next to a player name. */
export function Chip({ player }: { player: Player }) {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx={12} cy={12} r={11.5} fill={CHIP_RING} />
      <circle
        cx={12}
        cy={12}
        r={8.5}
        fill={player === WHITE ? WHITE_CHECKER : BLACK_CHECKER}
        stroke={BLACK_CHECKER}
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** Hourglass shown in the panel of the player waiting for the other one. */
export function Hourglass() {
  return (
    <svg width={26} height={34} viewBox="0 0 26 34" role="img" aria-label="Waiting">
      <title>Waiting</title>
      <path d="M3 2h20M3 32h20" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path
        d="M5 3c0 8 6 10 6 14s-6 6-6 14h16c0-8-6-10-6-14s6-6 6-14z"
        fill="none"
        stroke={INK}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path
        d="M8.5 9h9c-1 2.5-4.5 4-4.5 6.5c0-2.5-3.5-4-4.5-6.5zM7.5 30c.5-3 3-4.5 5.5-6c2.5 1.5 5 3 5.5 6z"
        fill={INK}
      />
    </svg>
  );
}

/** Hamburger icon of the menu button. */
export function MenuIcon() {
  return (
    <svg width={22} height={18} viewBox="0 0 22 18" aria-hidden="true">
      <path
        d="M1 2h20M1 9h20M1 16h20"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Two circling arrows of the button that turns a dialog to the other player. */
export function TurnIcon() {
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20 3.5v5.5h-5.5M4 20.5v-5.5h5.5M4.6 9.5a8 8 0 0 1 13.2-3L20 9M19.4 14.5a8 8 0 0 1-13.2 3L4 15"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
