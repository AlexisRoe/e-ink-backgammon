import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { BLACK_CHECKER, CHIP_RING, WHITE_CHECKER } from "@/styles/theme.constants";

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
