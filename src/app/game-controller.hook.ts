import { useCallback, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  BAR_PIP,
  NO_PLAYER,
  OPENING_DICE_COUNT,
  ROLL_DICE_COUNT,
} from "@/engine/backgammon.constants";
import type { MoveFrom, Player } from "@/engine/backgammon.types";
import type { Game, TargetOption, Targets } from "@/engine/game.types";
import { opponent, WHITE } from "@/engine/position.utils";
import {
  isComplete,
  isUntouched,
  maxGroupSize,
  movableSources,
  routeGroups,
  targetsFor,
} from "@/engine/turn.utils";
import { type BoardLocation, decideTap, NO_KEYS } from "@/features/board/board-tap.utils";
import type { DialogState, RouteChoice } from "@/features/dialogs/dialog.types";
import { rollDie } from "@/features/dice/random-die.utils";
import type { RollAnimation } from "@/features/dice/roll-animation.hook";
import type { PanelAction } from "@/features/panel/panel-view.utils";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { type SettingsData, useSettingsStore } from "@/stores/settings.store";
import { useNoMoveCountdown } from "./no-move-countdown.hook";

/** Targets of an unselected or frozen board, shared so the board's memo sees no change. */
const NO_TARGETS: Targets = {};

/** Point number as seen by `player` ("off" stays "off"). */
function viewPoint(location: number | "off", player: Player): string {
  if (location === "off") return "off";

  return String(player === WHITE ? location : BAR_PIP - location);
}

/** Route choices for the dialog, with the stops and hits numbered from `player`'s view. */
export function routeChoices(options: readonly TargetOption[], player: Player): RouteChoice[] {
  return routeGroups(options).map((group) => ({
    moves: group.moves,
    via: group.moves
      .slice(0, -1)
      .map((move) => viewPoint(move.to, player))
      .join(", "),
    hits: group.hits.map((point) => viewPoint(point, player)).join(", "),
  }));
}

/** Everything the game screen shows and every handler it wires to its parts. */
export interface GameController {
  /** The running game. */
  game: Game;
  /** Selected checker location, or null. */
  selected: MoveFrom | null;
  /** Number of checkers selected there; more than one only after a double. */
  selectedCount: number;
  /** Targets all selected checkers can reach (empty while the board is frozen). */
  targets: Targets;
  /** Locations the next checker can move from. */
  sources: ReadonlySet<string>;
  /** True while the player on turn may move (move phase, no animation running). */
  moving: boolean;
  /** Seconds left before a roll without legal moves passes the turn. */
  countdown: number;
  /** Open dialog, or null. */
  dialog: DialogState | null;
  /**
   * Player the open dialog faces: who opened the menu, the mover choosing a
   * route, or the winner, until the dialog is turned.
   */
  dialogPlayer: Player;
  /** Opens a dialog that needs no data. */
  openDialog: (kind: Exclude<DialogState["kind"], "route">) => void;
  /** Turns the open dialog, and the dialogs opened from it, to the other player. */
  turnDialog: () => void;
  /** Closes the open dialog. */
  closeDialog: () => void;
  /** Starts a new game at once and closes the dialog. */
  startNew: () => void;
  /** Starts a new game, asking first while a game is running. */
  askNew: () => void;
  /** Handles a button on a player panel (stable identity). */
  onPanelAction: (action: PanelAction, player: Player) => void;
  /** Opens the menu for `player`, whose panel button was tapped (stable identity). */
  onMenu: (player: Player) => void;
  /** Handles a tap on the board (stable identity). */
  onBoardTap: (location: BoardLocation) => void;
  /** Plays the route chosen in the route dialog. */
  chooseRoute: (route: RouteChoice) => void;
  /** `player` resigns. */
  resign: (player: Player) => void;
  /** Saves the settings and applies the names to the running game. */
  saveSettings: (data: SettingsData) => void;
  /** Clears the game history. */
  clearHistory: () => void;
}

/**
 * Game screen logic: reads the game store, derives what the board can move,
 * runs dice rolls through `animation` and keeps track of the open dialog.
 */
export function useGameController(animation: RollAnimation): GameController {
  const { game, sequences, maxLen, selected, selectedCount } = useGameStore(
    useShallow((state) => ({
      game: state.game,
      sequences: state.sequences,
      maxLen: state.maxLen,
      selected: state.selected,
      selectedCount: state.selectedCount,
    })),
  );
  const actions = useGameStore.getState();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [dialogPlayer, setDialogPlayer] = useState<Player>(WHITE);

  // Show the result whenever a game ends (and on start when the last game is over).
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-open only for a new game id
  useEffect(() => {
    if (game.phase !== "over") return;

    if (game.winner !== NO_PLAYER) setDialogPlayer(game.winner);

    setDialog({ kind: "over" });
  }, [game.phase, game.id]);

  const moving = game.phase === "moving" && !animation.animating;
  const noMoveSeconds = useSettingsStore((state) => state.noMoveSeconds);
  const countdown = useNoMoveCountdown(
    noMoveSeconds,
    game.phase === "nomove",
    `${game.id}:${game.turns}`,
    actions.handOver,
  );
  const sources = useMemo(
    () => (game.phase === "moving" ? movableSources(sequences, game.played) : NO_KEYS),
    [game.phase, sequences, game.played],
  );
  const targets = useMemo(
    () =>
      selected === null ? NO_TARGETS : targetsFor(sequences, game.played, selected, selectedCount),
    [sequences, game.played, selected, selectedCount],
  );

  const closeDialog = useCallback(() => setDialog(null), []);
  const openDialog = useCallback<GameController["openDialog"]>((kind) => setDialog({ kind }), []);
  const turnDialog = useCallback(() => setDialogPlayer(opponent), []);
  const onMenu = useCallback((player: Player) => {
    setDialogPlayer(player);
    setDialog({ kind: "menu" });
  }, []);

  /** Starts a new game at once and closes the dialog. */
  const startNew = () => {
    actions.startNew();
    setDialog(null);
  };

  /** Starts a new game, asking first while a game is running. */
  const askNew = () => {
    if (game.phase === "over" || isUntouched(game)) startNew();
    else setDialog({ kind: "askNew" });
  };

  const onPanelAction = useStableCallback((action: PanelAction, player: Player) => {
    if (animation.animating) return;

    switch (action) {
      case "open": {
        const die = rollDie();
        animation.play([player], [OPENING_DICE_COUNT], [[die]], () =>
          useGameStore.getState().applyOpeningDie(player, die),
        );
        break;
      }
      case "roll": {
        const firstDie = rollDie();
        const secondDie = rollDie();
        animation.play([game.turn], [ROLL_DICE_COUNT], [[firstDie, secondDie]], () =>
          useGameStore.getState().applyRoll(firstDie, secondDie),
        );
        break;
      }
      case "double":
        actions.offerDouble();
        break;
      case "take":
        actions.take();
        break;
      case "drop":
        actions.drop();
        break;
      case "handOver":
        actions.handOver();
        break;
      case "new":
        startNew();
        break;
    }
  });

  /** Moves to a target directly, or asks which route to take when routes hit differently. */
  const moveToTarget = (options: TargetOption[]) => {
    const routes = routeChoices(options, game.turn);
    const onlyRoute = routes.length === 1 ? options[0] : undefined;

    if (onlyRoute) actions.doMoves(onlyRoute.moves);
    else if (routes.length > 1) {
      setDialogPlayer(game.turn);
      setDialog({ kind: "route", routes });
    }
  };

  const onBoardTap = useStableCallback((location: BoardLocation) => {
    if (!moving || isComplete(game, maxLen)) return;

    const canAdd =
      selected !== null && selectedCount < maxGroupSize(sequences, game.played, selected);
    const tap = decideTap(location, selected, targets, sources, canAdd);

    if (tap.type === "move") moveToTarget(tap.options);
    else if (tap.type === "select") actions.select(tap.src);
    else if (tap.type === "add") actions.addToSelection();
  });

  return {
    game,
    selected,
    selectedCount,
    targets: moving ? targets : NO_TARGETS,
    sources,
    moving,
    countdown,
    dialog,
    dialogPlayer,
    openDialog,
    turnDialog,
    closeDialog,
    startNew,
    askNew,
    onPanelAction,
    onMenu,
    onBoardTap,
    chooseRoute: (route) => {
      setDialog(null);
      actions.doMoves(route.moves);
    },
    resign: (player) => {
      setDialog(null);
      actions.resign(player);
    },
    saveSettings: (data) => {
      useSettingsStore.getState().save(data);
      actions.renamePlayers(data.names);
      setDialog(null);
    },
    clearHistory: () => {
      useHistoryStore.getState().clear();
      setDialog(null);
    },
  };
}
