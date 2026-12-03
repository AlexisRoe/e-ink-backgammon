import type { Player } from "@/engine/backgammon.types";
import type { Game } from "@/engine/game.types";
import { isUntouched } from "@/engine/turn.utils";
import { Die, dieSize } from "@/features/dice/die.component";
import type { FrameDie } from "@/features/dice/roll-animation.hook";
import { Chip, Hourglass, MenuIcon } from "./icons.component";
import { type PanelAction, panelDice, panelView } from "./panel-view.utils";

interface PlayerPanelProps {
  player: Player;
  game: Game;
  cubeEnabled: boolean;
  /** Turn the panel upside down (face-to-face play). */
  flip: boolean;
  portrait: boolean;
  animating: boolean;
  /** Dice of the running roll animation for this player, if any. */
  frame: FrameDie[] | undefined;
  onAction: (action: PanelAction, player: Player) => void;
  onMenu: () => void;
}

/** Player rail: name, dice, message or hourglass, and the buttons of the current phase. */
export function PlayerPanel({
  player,
  game,
  cubeEnabled,
  flip,
  portrait,
  animating,
  frame,
  onAction,
  onMenu,
}: PlayerPanelProps) {
  const view = panelView(game, player, cubeEnabled);
  const dice = panelDice(game, player);
  const cls = ["panel", view.active ? "on" : "", flip ? "flip" : ""].filter(Boolean).join(" ");
  return (
    <section
      className={cls}
      aria-label={`${game.names[player]} (${player === 0 ? "White" : "Black"})`}
      data-player={player}
    >
      <div className="pin">
        <div className="who">
          <div className="nm">
            <Chip player={player} />
            <span>{game.names[player]}</span>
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
                  size={dieSize(isUntouched(game) ? 1 : dice.length, portrait)}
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
              disabled={animating}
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
