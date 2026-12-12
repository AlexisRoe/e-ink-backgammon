import { memo } from "react";
import type { Player } from "@/engine/backgammon.types";
import { WHITE } from "@/engine/position.utils";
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

/** Props of {@link PlayerPanel}. */
interface PlayerPanelProps {
  /** Owner of the rail. */
  player: Player;
  /** Player name. */
  name: string;
  /** Message, buttons and state from `panelView`. */
  view: PanelView;
  /** Dice from `panelDice`. */
  dice: readonly PanelDie[];
  /** Number of dice the die size is chosen for. */
  dieCount: number;
  /** Turn the panel upside down (face-to-face play). */
  flip: boolean;
  /** Portrait layout (smaller dice). */
  portrait: boolean;
  /** A roll animation runs: buttons ignore taps but look unchanged (no extra e-ink refresh). */
  animating: boolean;
  /** Dice of the running roll animation for this player, if any. */
  frame: FrameDie[] | undefined;
  /** Called when a phase button is tapped. */
  onAction: (action: PanelAction, player: Player) => void;
  /** Opens the menu for `player`. */
  onMenu: (player: Player) => void;
}

/** Draws the rail for {@link PlayerPanel}. */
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
  const className = ["panel", view.active ? "on" : "", flip ? "flip" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={className}
      aria-label={`${name} (${player === WHITE ? "White" : "Black"})`}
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
            ? frame.map((die, i) => (
                <Die
                  // biome-ignore lint/suspicious/noArrayIndexKey: dice positions are fixed
                  key={i}
                  value={die.value}
                  size={dieSize(frame.length, portrait)}
                  rotation={die.rotation}
                  offsetX={die.offsetX}
                  offsetY={die.offsetY}
                />
              ))
            : dice.map((die, i) => (
                <Die
                  // biome-ignore lint/suspicious/noArrayIndexKey: dice positions are fixed
                  key={i}
                  value={die.value}
                  size={dieSize(dieCount, portrait)}
                  used={die.used}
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
          {view.buttons.map((button) => (
            <button
              key={button.action}
              type="button"
              className={button.primary ? "pri" : undefined}
              aria-disabled={animating || undefined}
              onClick={() => onAction(button.action, player)}
            >
              {button.label}
            </button>
          ))}
          <button
            type="button"
            className="sm ico"
            aria-label="Menu"
            title="Menu"
            onClick={() => onMenu(player)}
          >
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
  (prev, next) =>
    prev.player === next.player &&
    prev.name === next.name &&
    prev.dieCount === next.dieCount &&
    prev.flip === next.flip &&
    prev.portrait === next.portrait &&
    prev.animating === next.animating &&
    prev.frame === next.frame &&
    prev.onAction === next.onAction &&
    prev.onMenu === next.onMenu &&
    samePanelView(prev.view, next.view) &&
    samePanelDice(prev.dice, next.dice),
);
