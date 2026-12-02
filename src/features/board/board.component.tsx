import { type MouseEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { MoveFrom, Player, Position } from "@/engine/backgammon.types";
import type { Game, Targets } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { actor } from "@/engine/turn.utils";
import {
  BOARD_WIDTH,
  barSlot,
  boardHeight,
  clientToBoard,
  f1,
  type Geometry,
  geometry,
  hitTest,
  pointX,
  slotY,
  trayY,
} from "./board-geometry.utils";
import { targetLabel } from "./board-tap.utils";
import { Checker } from "./checker.component";
import { SvgText } from "./svg-text.component";

interface BoardProps {
  game: Game;
  sel: MoveFrom | null;
  targets: Targets;
  /** Locations the next checker can move from (highlighted while nothing is selected). */
  sources: ReadonlySet<string>;
  /** True while the player on turn may move (move phase, no animation running). */
  moving: boolean;
  cubeEnabled: boolean;
  /** Outline the reachable targets of the selected checker; taps work either way. */
  showTargets: boolean;
  portrait: boolean;
  /** Changes whenever the layout may have changed, to re-measure the board. */
  layoutKey: number;
  onTap: (location: number | "bar" | "off" | null) => void;
}

const ALL_PLAYERS: readonly Player[] = [WHITE, BLACK];

function stack(g: Geometry, pos: Position, i: number, portrait: boolean): ReactNode[] {
  const v = pos.pts[i] ?? 0;
  if (!v) return [];
  const p: Player = v > 0 ? WHITE : BLACK;
  const n = Math.abs(v);
  const show = Math.min(n, 5);
  const out: ReactNode[] = [];
  for (let k = 0; k < show; k++) {
    out.push(
      <Checker
        key={`c${i}-${k}`}
        x={pointX(g, i)}
        y={slotY(g, i, k)}
        player={p}
        r={g.r}
        label={n > 5 && k === show - 1 ? n : undefined}
        portrait={portrait}
      />,
    );
  }
  return out;
}

/** The backgammon board as one SVG, turned by 90° in portrait. */
export function Board({
  game,
  sel,
  targets,
  sources,
  moving,
  cubeEnabled,
  showTargets,
  portrait,
  layoutKey,
  onTap,
}: BoardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ cw: 0, ch: 0 });

  // biome-ignore lint/correctness/useExhaustiveDependencies: layoutKey and portrait trigger re-measuring
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (el) setSize({ cw: el.clientWidth, ch: el.clientHeight });
  }, [layoutKey, portrait]);

  const Wd = BOARD_WIDTH;
  const Hd = boardHeight(size.cw, size.ch, portrait);
  const g = geometry(Wd, Hd);
  const pos = game.pos;
  const persp = game.phase === "opening" || game.phase === "over" ? WHITE : actor(game);
  const showSources = moving && sel === null;
  const T = (x: number, y: number, s: string | number, fs: number, fill: string, w = 700) => (
    <SvgText x={x} y={y} size={fs} fill={fill} weight={w} portrait={portrait}>
      {s}
    </SvgText>
  );

  const handleClick = (ev: MouseEvent<SVGSVGElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const p = clientToBoard(rect, ev.clientX, ev.clientY, g, portrait);
    onTap(hitTest(g, p.x, p.y));
  };

  const parts: ReactNode[] = [];
  parts.push(
    <rect key="bg" x={1.5} y={1.5} width={Wd - 3} height={f1(Hd - 3)} fill="var(--paper)" />,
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

  // Points and their numbers, seen from the player to move.
  for (let i = 1; i <= 24; i++) {
    const x = pointX(g, i);
    const top = i >= 13;
    const yb = top ? g.m : Hd - g.m;
    const yt = top ? g.m + g.pl : Hd - g.m - g.pl;
    const tgt = showTargets && Boolean(targets[String(i)]);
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
    if (showSources && sources.has(String(i))) {
      parts.push(
        <g key={`lb${i}`} data-source={i}>
          <rect x={f1(x - 17)} y={f1(ly - 13)} width={34} height={26} rx={5} fill="var(--ink)" />
          {T(x, ly, lbl, 18, "var(--paper)")}
        </g>,
      );
    } else {
      parts.push(<g key={`lb${i}`}>{T(x, ly, lbl, 16, "var(--ink)", 400)}</g>);
    }
  }

  // Where the opponent's checkers landed last turn.
  if (game.phase === "preroll" || game.phase === "offer") {
    game.last.forEach((m, idx) => {
      if (m.to === "off") return;
      const n = Math.abs(pos.pts[m.to] ?? 0);
      if (!n) return;
      parts.push(
        <circle
          // biome-ignore lint/suspicious/noArrayIndexKey: moves of one turn have a fixed order
          key={`last${idx}`}
          cx={f1(pointX(g, m.to))}
          cy={f1(slotY(g, m.to, Math.min(n, 5) - 1))}
          r={f1(g.r + 5)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={2}
          strokeDasharray="3 5"
        />,
      );
    });
  }

  for (let i = 1; i <= 24; i++) parts.push(...stack(g, pos, i, portrait));

  // Checkers on the bar.
  for (const p of ALL_PLAYERS) {
    const n = pos.bar[p];
    const show = Math.min(n, 3);
    for (let k = 0; k < show; k++) {
      const c = barSlot(g, p, k);
      parts.push(
        <Checker
          key={`bar${p}-${k}`}
          x={c.x}
          y={c.y}
          player={p}
          r={Math.min(g.r, g.bw / 2 - 3)}
          label={n > 3 && k === show - 1 ? n : undefined}
          portrait={portrait}
        />,
      );
    }
  }

  // Bear-off trays.
  for (const p of ALL_PLAYERS) {
    const t = trayY(g, p);
    const n = pos.off[p];
    const tg = showTargets && p === game.turn && Boolean(targets.off);
    parts.push(
      <rect
        key={`tray${p}`}
        x={f1(g.xt)}
        y={f1(t.y0)}
        width={f1(g.tw)}
        height={f1(t.y1 - t.y0)}
        rx={4}
        fill="var(--soft)"
        stroke="var(--ink)"
        strokeWidth={tg ? 6 : 2.5}
        strokeDasharray={tg ? "14 7" : undefined}
      />,
    );
    const sh = Math.min(g.cd * 0.3, (t.y1 - t.y0 - 50) / 15);
    for (let k = 0; k < n; k++) {
      const y = p === WHITE ? t.y1 - 4 - (k + 1) * sh : t.y0 + 4 + k * sh;
      parts.push(
        <rect
          key={`off${p}-${k}`}
          x={f1(g.xt + 6)}
          y={f1(y)}
          width={f1(g.tw - 12)}
          height={f1(sh - 1.5)}
          rx={2}
          fill={p === WHITE ? "#fff" : "#000"}
          stroke={p === WHITE ? "#000" : "var(--ink)"}
          strokeWidth={1.5}
        />,
      );
    }
    const ly = p === WHITE ? t.y0 + 20 : t.y1 - 20;
    if (n)
      parts.push(<g key={`offn${p}`}>{T(g.xt + g.tw / 2, ly, `${n}/15`, 17, "var(--ink)")}</g>);
  }

  // Doubling cube: centred on the bar, or at the owner's tray.
  if (cubeEnabled) {
    const sz = Math.min(g.bw * 0.78, g.cd * 0.9);
    const owner = game.cube.owner;
    const x = owner === -1 ? g.xb + g.bw / 2 : g.xt + g.tw / 2;
    const y = owner === -1 ? g.H / 2 : g.H / 2 + (owner === WHITE ? 1 : -1) * (sz * 0.62);
    const val = owner === -1 && game.cube.value === 1 ? 64 : game.cube.value;
    parts.push(
      <g key="cube" data-testid="cube">
        <rect
          x={f1(x - sz / 2)}
          y={f1(y - sz / 2)}
          width={f1(sz)}
          height={f1(sz)}
          rx={6}
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth={3}
        />
        {T(x, y, val, sz * 0.48, "var(--ink)")}
      </g>,
    );
  }

  // Selected checker and its reachable targets.
  if (moving && sel !== null) {
    let c: { x: number; y: number };
    if (sel === "bar") c = barSlot(g, game.turn, Math.min(pos.bar[game.turn], 3) - 1);
    else c = { x: pointX(g, sel), y: slotY(g, sel, Math.min(Math.abs(pos.pts[sel] ?? 0), 5) - 1) };
    parts.push(
      <circle
        key="sel"
        data-testid="selection"
        cx={f1(c.x)}
        cy={f1(c.y)}
        r={f1(g.r + 7)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={5}
        strokeDasharray="9 6"
      />,
    );
    for (const key of showTargets ? Object.keys(targets) : []) {
      const opts = targets[key] ?? [];
      const first = opts[0];
      if (!first) continue;
      const lbl = targetLabel(
        game.dice,
        first.moves.map((m) => m.die),
      );
      const hit = opts.some((o) => o.moves[o.moves.length - 1]?.hit);
      let x: number;
      let y: number;
      if (key === "off") {
        const t = trayY(g, game.turn);
        x = g.xt + g.tw / 2;
        y = (t.y0 + t.y1) / 2;
      } else {
        const i = Number(key);
        const v = pos.pts[i] ?? 0;
        const n = Math.abs(v);
        const mine = v * (game.turn === WHITE ? 1 : -1) > 0;
        x = pointX(g, i);
        y = slotY(g, i, mine ? Math.min(n, 4) : 0);
      }
      const rr = Math.min(g.r, key === "off" ? g.tw / 2 - 4 : g.r);
      const fs = rr * (lbl.length <= 1 ? 0.95 : lbl.length <= 3 ? 0.62 : 0.5);
      parts.push(
        <g key={`tg${key}`} data-target={key}>
          <circle
            cx={f1(x)}
            cy={f1(y)}
            r={f1(rr)}
            fill="var(--paper)"
            stroke="var(--ink)"
            strokeWidth={4}
          />
          <circle
            cx={f1(x)}
            cy={f1(y)}
            r={f1(rr - 7)}
            fill="none"
            stroke="var(--ink)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          {hit ? (
            <>
              {T(x, y - rr * 0.22, lbl, fs * 0.85, "var(--ink)")}
              {T(x, y + rr * 0.42, "HIT", rr * 0.32, "var(--ink)")}
            </>
          ) : (
            T(x, y, lbl, fs, "var(--ink)")
          )}
        </g>,
      );
    }
  }

  return (
    <div className="bw" ref={wrapRef}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the board is a touch surface; all other actions have buttons */}
      <svg
        className="board"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Backgammon board"
        viewBox={portrait ? `0 0 ${f1(Hd)} ${Wd}` : `0 0 ${Wd} ${f1(Hd)}`}
        onClick={handleClick}
      >
        <g transform={portrait ? `translate(${f1(Hd)} 0) rotate(90)` : undefined}>{parts}</g>
      </svg>
    </div>
  );
}
