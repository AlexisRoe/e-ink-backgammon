import { memo } from "react";
import type { Player } from "@/engine/backgammon.types";
import { Die, dieSize } from "@/features/dice/die.component";
import type { FrameDie } from "@/features/dice/roll-animation.hook";
import { Chip, Hourglass, MenuIcon } from "./icons.component";
import {
  type PanelAction,
  type PanelDie,
  type PanelView,
  samePanelDice,
  samePanelView,
} from "./panel-view.utils";

interface PlayerPanelProps {
  player: Player;
  name: string;
  /** Message, buttons and state from `panelView`. */
  view: PanelView;
  /** Dice from `panelDice`. */
  dice: readonly PanelDie[];
  /** Number of dice the die size is chosen for. */
  dieCount: number;
  /** Turn the panel upside down (face-to-face play). */
  flip: boolean;
  portrait: boolean;
  /** A roll animation runs: buttons ignore taps but look unchanged (no extra e-ink refresh). */
  animating: boolean;
  /** Dice of the running roll animation for this player, if any. */
  frame: FrameDie[] | undefined;
  onAction: (action: PanelAction, player: Player) => void;
  onMenu: () => void;
}

function PlayerPanelView({
  player,
  name,
  view,
  dice,
  dieCount,
  flip,
  portrait,
  animating,
  frame,
  onAction,
  onMenu,
}: PlayerPanelProps) {
  const cls = ["panel", view.active ? "on" : "", flip ? "flip" : ""].filter(Boolean).join(" ");
  return (
    <section
      className={cls}
      aria-label={`${name} (${player === 0 ? "White" : "Black"})`}
      data-player={player}
    >
      <div className="pin">
        <div className="who">
          <div className="nm">
            <Chip player={player} />
            <span>{name}</span>
          </div>
        </div>
        <div className="dice">
          {frame
            ? frame.map((d, i) => (
                <Die
                  // biome-ignore lint/suspicious/noArrayIndexKey: dice positions are fixed
                  key={i}
                  value={d.value}
                  size={dieSize(frame.length, portrait)}
                  rot={d.rot}
                  dx={d.dx}
                  dy={d.dy}
                />
              ))
            : dice.map((d, i) => (
                <Die
                  // biome-ignore lint/suspicious/noArrayIndexKey: dice positions are fixed
                  key={i}
                  value={d.value}
                  size={dieSize(dieCount, portrait)}
                  used={d.used}
                />
              ))}
        </div>
        {view.message === null ? (
          <>
            <div className="msg" />
            <div className="wait">
              <Hourglass />
            </div>
          </>
        ) : (
          <div className="msg" aria-live="polite">
            {view.message}
          </div>
        )}
        <div className="btns">
          {view.buttons.map((b) => (
            <button
              key={b.action}
              type="button"
              className={b.primary ? "pri" : undefined}
              aria-disabled={animating || undefined}
              onClick={() => onAction(b.action, player)}
            >
              {b.label}
            </button>
          ))}
          <button type="button" className="sm ico" aria-label="Menu" title="Menu" onClick={onMenu}>
            <MenuIcon />
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * Player rail: name, dice, message or hourglass, and the buttons of the current
 * phase. Re-renders only when its own content changes, so the other player's
 * rail is never touched.
 */
export const PlayerPanel = memo(
  PlayerPanelView,
  (a, b) =>
    a.player === b.player &&
    a.name === b.name &&
    a.dieCount === b.dieCount &&
    a.flip === b.flip &&
    a.portrait === b.portrait &&
    a.animating === b.animating &&
    a.frame === b.frame &&
    a.onAction === b.onAction &&
    a.onMenu === b.onMenu &&
    samePanelView(a.view, b.view) &&
    samePanelDice(a.dice, b.dice),
);
