import { CUBE_FACTOR, TURNS_PER_ROUND } from "@/engine/backgammon.constants";
import type { Player } from "@/engine/backgammon.types";
import type { Game } from "@/engine/game.types";
import { actor, canDouble, isUntouched } from "@/engine/turn.utils";

/** A button in a player panel. */
export type PanelAction = "open" | "roll" | "double" | "take" | "drop" | "handOver" | "new";

/** Button shown in a panel. */
export interface PanelButton {
  /** What the button does. */
  action: PanelAction;
  /** Button text. */
  label: string;
  /** Drawn as the main action. */
  primary: boolean;
}

/** Content of one player panel. */
export interface PanelView {
  /** The player has to act now (name in bold). */
  active: boolean;
  /** Message text, or null to show the hourglass. */
  message: string | null;
  /** Buttons of the current phase. */
  buttons: PanelButton[];
}

/** Dice shown in a panel and whether each one is used. */
export interface PanelDie {
  /** Face value 1–6. */
  value: number;
  /** Already played this turn (or the lost opening die). */
  used: boolean;
}

/** Message and buttons of a panel, without the active flag. */
type PanelContent = Omit<PanelView, "active">;

/** True when `player` may roll an opening die now (not rolled yet, or after a tie). */
function mayRollOpening(game: Game, player: Player): boolean {
  const [whiteDie, blackDie] = game.openDice;

  return !game.openDice[player] || (whiteDie > 0 && blackDie > 0);
}

/** Opening: roll your die, or wait for the other player. */
function openingContent(game: Game, player: Player): PanelContent {
  if (!mayRollOpening(game, player)) {
    return { message: `Rolled ${game.openDice[player]} — waiting`, buttons: [] };
  }

  return {
    message: game.notes[player] || "Roll your die — highest starts",
    buttons: [{ action: "open", label: "Roll", primary: true }],
  };
}

/** Before the roll: the player on turn rolls or doubles; the other waits. */
function prerollContent(game: Game, player: Player, cubeEnabled: boolean): PanelContent {
  const note = game.notes[player];

  if (player !== game.turn) return { message: isUntouched(game) ? note : null, buttons: [] };

  const round = Math.floor(game.turns / TURNS_PER_ROUND) + 1;
  const buttons: PanelButton[] = [{ action: "roll", label: "Roll", primary: true }];

  if (canDouble(game, player, cubeEnabled)) {
    buttons.push({
      action: "double",
      label: `Double ×${game.cube.value * CUBE_FACTOR}`,
      primary: false,
    });
  }

  return { message: `${note ? `${note} · ` : ""}Round ${round}`, buttons };
}

/** Double offered: the opponent takes or drops. */
function offerContent(game: Game, player: Player): PanelContent {
  if (player !== actor(game)) return { message: null, buttons: [] };

  return {
    message: `${game.names[game.turn]} doubles to ${game.cube.value * CUBE_FACTOR}`,
    buttons: [
      { action: "take", label: "Take", primary: true },
      { action: "drop", label: "Drop", primary: false },
    ],
  };
}

/** Moving: a hint for the player on turn; the note stays until the first move. */
function movingContent(game: Game, player: Player): PanelContent {
  if (player !== game.turn) return { message: null, buttons: [] };

  const note = game.notes[player];

  if (note && !game.played.length) return { message: note, buttons: [] };

  return { message: game.pos.bar[player] ? "Enter from the bar" : "Tap a checker", buttons: [] };
}

/** No legal move: the roller sees the countdown and may hand over at once; the other waits. */
function noMoveContent(game: Game, player: Player, countdown: number): PanelContent {
  if (player !== game.turn) return { message: null, buttons: [] };

  return {
    message: `No move possible · ${countdown}`,
    buttons: [{ action: "handOver", label: "Hand over", primary: true }],
  };
}

/** Game over: result per player and a "New game" button. */
function overContent(game: Game, player: Player): PanelContent {
  const points = game.result?.points ?? 0;

  return {
    message: player === game.winner ? `Winner — ${points} pt${points > 1 ? "s" : ""}` : "Lost",
    buttons: [{ action: "new", label: "New game", primary: true }],
  };
}

/**
 * Message, buttons and state of `player`'s panel. `countdown` is the number of
 * seconds left before a roll without legal moves passes the turn.
 */
export function panelView(
  game: Game,
  player: Player,
  cubeEnabled: boolean,
  countdown = 0,
): PanelView {
  switch (game.phase) {
    case "opening":
      return { active: mayRollOpening(game, player), ...openingContent(game, player) };
    case "preroll":
      return {
        active: actor(game) === player,
        ...prerollContent(game, player, cubeEnabled),
      };
    case "offer":
      return { active: actor(game) === player, ...offerContent(game, player) };
    case "moving":
      return { active: actor(game) === player, ...movingContent(game, player) };
    case "nomove":
      return { active: actor(game) === player, ...noMoveContent(game, player, countdown) };
    case "over":
      return { active: false, ...overContent(game, player) };
  }
}

/**
 * Dice of `player`: the opening die (the loser's marked used once the start is
 * decided), or the current roll with played dice marked used.
 */
export function panelDice(game: Game, player: Player): PanelDie[] {
  if (isUntouched(game)) {
    const openingDie = game.openDice[player];
    const lostStart = game.phase === "preroll" && game.turn !== player;

    return openingDie ? [{ value: openingDie, used: lostStart }] : [];
  }

  if (game.turn !== player || !game.dice.length) return [];

  const unmarkedUses = new Map<number, number>();

  for (const move of game.played) {
    unmarkedUses.set(move.die, (unmarkedUses.get(move.die) ?? 0) + 1);
  }

  return game.dice.map((die) => {
    const uses = unmarkedUses.get(die) ?? 0;

    if (uses > 0) unmarkedUses.set(die, uses - 1);

    return { value: die, used: uses > 0 };
  });
}

/** True when both buttons look and act the same. */
function sameButton(first: PanelButton, second: PanelButton | undefined): boolean {
  return (
    second !== undefined &&
    first.action === second.action &&
    first.label === second.label &&
    first.primary === second.primary
  );
}

/** True when both panel views show the same state, message and buttons. */
export function samePanelView(first: PanelView, second: PanelView): boolean {
  if (first === second) return true;

  if (first.active !== second.active || first.message !== second.message) return false;

  if (first.buttons.length !== second.buttons.length) return false;

  return first.buttons.every((button, i) => sameButton(button, second.buttons[i]));
}

/** True when both lists show the same dice. */
export function samePanelDice(first: readonly PanelDie[], second: readonly PanelDie[]): boolean {
  if (first === second) return true;

  if (first.length !== second.length) return false;

  return first.every((die, i) => die.value === second[i]?.value && die.used === second[i]?.used);
}
