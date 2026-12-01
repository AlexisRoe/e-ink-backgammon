import type { Player } from "@/engine/backgammon.types";
import type { Game } from "@/engine/game.types";
import { actor, canDouble } from "@/engine/turn.utils";

/** A button in a player panel. */
export type PanelAction = "open" | "roll" | "double" | "take" | "drop" | "new";

/** Button shown in a panel. */
export interface PanelButton {
  action: PanelAction;
  label: string;
  primary: boolean;
}

/** Content of one player panel. */
export interface PanelView {
  /** The player has to act now (name in bold). */
  active: boolean;
  /** Message text, or null to show the hourglass. */
  message: string | null;
  buttons: PanelButton[];
}

/** Dice shown in a panel and whether each one is used. */
export interface PanelDie {
  value: number;
  used: boolean;
}

/** Message, buttons and state of player `p`'s panel. */
export function panelView(game: Game, p: Player, cubeEnabled: boolean): PanelView {
  const active = game.phase !== "opening" && game.phase !== "over" && actor(game) === p;
  const round = Math.floor(game.turns / 2) + 1;
  const note = game.notes[p];
  const buttons: PanelButton[] = [];
  let message: string | null = note;
  switch (game.phase) {
    case "opening":
      if (!message) message = "Highest die starts";
      buttons.push({ action: "open", label: "Roll", primary: true });
      break;
    case "preroll":
      if (p === game.turn) {
        message = `${message ? `${message} · ` : ""}Round ${round}`;
        buttons.push({ action: "roll", label: "Roll", primary: true });
        if (canDouble(game, p, cubeEnabled)) {
          buttons.push({
            action: "double",
            label: `Double ×${game.cube.value * 2}`,
            primary: false,
          });
        }
      } else message = null;
      break;
    case "offer":
      if (p === actor(game)) {
        message = `${game.names[game.turn]} doubles to ${game.cube.value * 2}`;
        buttons.push({ action: "take", label: "Take", primary: true });
        buttons.push({ action: "drop", label: "Drop", primary: false });
      } else message = null;
      break;
    case "moving":
      if (p === game.turn) {
        if (!message || game.played.length) {
          message = game.pos.bar[p] ? "Enter from the bar" : "Tap a checker";
        }
      } else message = null;
      break;
    case "over": {
      const pts = game.result?.points ?? 0;
      message = p === game.winner ? `Winner — ${pts} pt${pts > 1 ? "s" : ""}` : "Lost";
      buttons.push({ action: "new", label: "New game", primary: true });
      break;
    }
  }
  return { active, message, buttons };
}

/** Dice of player `p`: the opening die, or the current roll with played dice marked used. */
export function panelDice(game: Game, p: Player): PanelDie[] {
  if (game.phase === "opening") {
    const v = game.openDice[p];
    return v ? [{ value: v, used: false }] : [];
  }
  if (game.turn !== p || !game.dice.length) return [];
  const usedCount = new Map<number, number>();
  for (const m of game.played) usedCount.set(m.die, (usedCount.get(m.die) ?? 0) + 1);
  return game.dice.map((d) => {
    const left = usedCount.get(d) ?? 0;
    if (left > 0) usedCount.set(d, left - 1);
    return { value: d, used: left > 0 };
  });
}
