import { memo, type ReactNode } from "react";
import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
import { f1, type Geometry, pointX } from "./board-geometry.utils";
import { sameKeys } from "./board-memo.utils";
import { SvgText } from "./svg-text.component";

interface BoardBaseProps {
  g: Geometry;
  /** Player whose view sets the point numbers. */
  persp: Player;
  /** Points whose number is boxed as a movable source. */
  sources: ReadonlySet<string>;
  /** Points outlined as reachable targets. */
  outlined: ReadonlySet<string>;
  portrait: boolean;
}

function BoardBaseView({ g, persp, sources, outlined, portrait }: BoardBaseProps) {
  const Hd = g.H;
  const parts: ReactNode[] = [];
  parts.push(
    <rect key="bg" x={1.5} y={1.5} width={g.W - 3} height={f1(Hd - 3)} fill="var(--paper)" />,
  );
  for (const x of [g.x0, g.xr]) {
    parts.push(
      <rect
        key={`half${x}`}
        x={f1(x)}
        y={g.m}
        width={f1(6 * g.pw)}
        height={f1(Hd - 2 * g.m)}
        fill="var(--paper)"
        stroke="var(--ink)"
        strokeWidth={2.5}
      />,
    );
  }
  parts.push(
    <rect
      key="bar"
      x={f1(g.xb)}
      y={g.m}
      width={f1(g.bw)}
      height={f1(Hd - 2 * g.m)}
      fill="var(--soft)"
      stroke="var(--ink)"
      strokeWidth={2.5}
    />,
  );

  for (let i = 1; i <= 24; i++) {
    const x = pointX(g, i);
    const top = i >= 13;
    const yb = top ? g.m : Hd - g.m;
    const yt = top ? g.m + g.pl : Hd - g.m - g.pl;
    const tgt = outlined.has(String(i));
    parts.push(
      <path
        key={`pt${i}`}
        d={`M${f1(x - g.pw / 2 + 2)} ${f1(yb)} L${f1(x)} ${f1(yt)} L${f1(x + g.pw / 2 - 2)} ${f1(yb)} Z`}
        fill={i % 2 ? "var(--mid)" : "var(--paper)"}
        stroke="var(--ink)"
        strokeWidth={tgt ? 6 : 1.5}
        strokeLinejoin="round"
        strokeDasharray={tgt ? "14 7" : undefined}
      />,
    );
    const ly = top ? g.m / 2 + 1 : Hd - g.m / 2 - 1;
    const lbl = persp === WHITE ? i : 25 - i;
    const src = sources.has(String(i));
    parts.push(
      <g key={`lb${i}`} data-source={src ? i : undefined}>
        {src && (
          <rect x={f1(x - 17)} y={f1(ly - 13)} width={34} height={26} rx={5} fill="var(--ink)" />
        )}
        <SvgText
          x={x}
          y={ly}
          size={src ? 18 : 16}
          fill={src ? "var(--paper)" : "var(--ink)"}
          weight={src ? 700 : 400}
          portrait={portrait}
        >
          {lbl}
        </SvgText>
      </g>,
    );
  }
  return <g data-layer="base">{parts}</g>;
}

/**
 * Static board: frame, bar, points and point numbers. Re-renders only when the
 * size, the numbering, the boxed sources or the outlined targets change.
 */
export const BoardBase = memo(
  BoardBaseView,
  (a, b) =>
    a.g === b.g &&
    a.persp === b.persp &&
    a.portrait === b.portrait &&
    sameKeys(a.sources, b.sources) &&
    sameKeys(a.outlined, b.outlined),
);
