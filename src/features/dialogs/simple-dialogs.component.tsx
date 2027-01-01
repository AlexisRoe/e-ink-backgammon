import { Button, Flex, Grid, Modal as LibraryModal, List, Text } from "e-ink-ui-lib";
import { NO_PLAYER, TURNS_PER_ROUND } from "@/engine/backgammon.constants";
import type { Player } from "@/engine/backgammon.types";
import type { Game } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { isUntouched } from "@/engine/turn.utils";
import type { RouteChoice } from "./dialog.types";
import { Modal } from "./modal.component";
import { gameEndText, plural } from "./result-text.utils";

/** Props of {@link MenuDialog}. */
interface MenuDialogProps {
  /** The running game (names, whether resigning is possible). */
  game: Game;
  /** Starts a new game. */
  onNew: () => void;
  /** Opens the history. */
  onHistory: () => void;
  /** Opens the settings. */
  onSettings: () => void;
  /** Opens the rules. */
  onRules: () => void;
  /** The given player resigns. */
  onResign: (player: Player) => void;
  /** Closes the menu. */
  onClose: () => void;
}

/** Main menu; resign buttons only while a game is running. */
export function MenuDialog({
  game,
  onNew,
  onHistory,
  onSettings,
  onRules,
  onResign,
  onClose,
}: MenuDialogProps) {
  const running = game.phase !== "over" && !isUntouched(game);
  return (
    <Modal title="Menu" onClose={onClose}>
      <Grid gap="sm">
        <Button.Outlined onClick={onNew}>New game</Button.Outlined>
        <Button.Outlined onClick={onHistory}>History</Button.Outlined>
        <Button.Outlined onClick={onSettings}>Settings</Button.Outlined>
        <Button.Outlined onClick={onRules}>Rules</Button.Outlined>
        {running && (
          <>
            <Button.Outlined onClick={() => onResign(WHITE)}>
              {game.names[WHITE]} resigns
            </Button.Outlined>
            <Button.Outlined onClick={() => onResign(BLACK)}>
              {game.names[BLACK]} resigns
            </Button.Outlined>
          </>
        )}
      </Grid>
      <LibraryModal.ActionButton>Back to game</LibraryModal.ActionButton>
    </Modal>
  );
}

/** Confirmation before abandoning an unfinished game. */
export function ConfirmNewDialog({ onNew, onClose }: { onNew: () => void; onClose: () => void }) {
  return (
    <Modal title="Start a new game?" onClose={onClose} onAccept={onNew}>
      <Text>The current game is not finished. It will be kept in the history as unfinished.</Text>
      <LibraryModal.CloseButton>Keep playing</LibraryModal.CloseButton>
      <LibraryModal.ActionButton>Start new game</LibraryModal.ActionButton>
    </Modal>
  );
}

/** Props of {@link GameOverDialog}. */
interface GameOverDialogProps {
  /** The finished game. */
  game: Game;
  /** Starts a new game. */
  onNew: () => void;
  /** Opens the history. */
  onHistory: () => void;
  /** Closes the dialog to look at the board. */
  onClose: () => void;
}

/** Result of a finished game. */
export function GameOverDialog({ game, onNew, onHistory, onClose }: GameOverDialogProps) {
  const { result } = game;

  if (!result || game.winner === NO_PLAYER) return null;

  const rounds = Math.ceil(game.turns / TURNS_PER_ROUND);

  return (
    <Modal title={`${game.names[game.winner]} wins`} onClose={onClose}>
      <Text>
        <b>{plural(result.points, "point")}</b> — {gameEndText(game)}, cube at {game.cube.value}.
      </Text>
      <Text>
        Finished in <b>{plural(rounds, "round")}</b> ({game.turns} turns).
      </Text>
      <Flex gap="sm" wrap className="actions">
        <Button onClick={onNew}>New game</Button>
        <Button.Outlined onClick={onHistory}>History</Button.Outlined>
        <Button.Outlined onClick={onClose}>Look at board</Button.Outlined>
      </Flex>
    </Modal>
  );
}

/** Confirmation before clearing the history. */
export function ConfirmClearDialog({
  onClear,
  onCancel,
}: {
  onClear: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title="Clear all history?" onClose={onCancel} onAccept={onClear}>
      <Text>This removes every recorded game and the point totals.</Text>
      <LibraryModal.CloseButton>Cancel</LibraryModal.CloseButton>
      <LibraryModal.ActionButton>Clear</LibraryModal.ActionButton>
    </Modal>
  );
}

/** Props of {@link RouteDialog}. */
interface RouteDialogProps {
  /** Routes that reach the same point but hit differently. */
  routes: RouteChoice[];
  /** Plays the chosen route. */
  onChoose: (route: RouteChoice) => void;
  /** Cancels without moving. */
  onClose: () => void;
}

/** Lets the player choose between routes to the same point that hit differently. */
export function RouteDialog({ routes, onChoose, onClose }: RouteDialogProps) {
  return (
    <Modal title="Choose your route" onClose={onClose}>
      <Text>Both routes reach the same point but hit differently.</Text>
      <Flex gap="sm" wrap className="actions">
        {routes.map((route) => (
          <Button.Outlined key={`${route.via}|${route.hits}`} onClick={() => onChoose(route)}>
            Via {route.via}
            {route.hits ? ` — hits on ${route.hits}` : " — no hit"}
          </Button.Outlined>
        ))}
      </Flex>
      <LibraryModal.CloseButton>Cancel</LibraryModal.CloseButton>
    </Modal>
  );
}

/** Short rules and how to play in this app. */
export function RulesDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Rules in brief" onClose={onClose} size="xl">
      <List>
        <List.Item>
          Each player rolls one die to start; the higher die starts, rolls both dice again and moves
          first. Ties re-roll.
        </List.Item>
        <List.Item>
          White moves from point 24 toward 1, Black the opposite way. Point numbers on the board are
          shown from the side of the player to move.
        </List.Item>
        <List.Item>
          Each die is a separate move. Doubles are played four times. You must use both dice if you
          can; if only one can be used, you must use the higher one.
        </List.Item>
        <List.Item>
          You may not land on a point held by two or more opposing checkers. Landing on a single one
          (a blot) hits it onto the bar.
        </List.Item>
        <List.Item>
          Checkers on the bar must re-enter in the opponent’s home board before any other move.
        </List.Item>
        <List.Item>
          Once all 15 checkers are in your home board you bear off: with the exact number, or a
          higher number from your highest occupied point. With “Bear off only with the exact number”
          in the settings, only the exact number bears off.
        </List.Item>
        <List.Item>
          Before rolling you may double. The opponent takes (and owns the cube) or drops and loses
          the current stake.
        </List.Item>
        <List.Item>
          Win = 1 × cube. Gammon (loser bore off nothing) = 2 ×. Backgammon (and loser still on the
          bar or in the winner’s home board) = 3 ×.
        </List.Item>
      </List>
      <Text>
        <b>Playing here:</b> tap a checker; every point it can reach is outlined with the dice it
        uses — single steps and every combined stop (unless the hints are turned off in the
        settings; tapping a reachable point still moves). Tap a marked point to move. After a
        double, tap the same stack again to move up to four checkers together. Moves are final, and
        the turn passes automatically once all playable dice are used. Points you can move from have
        their number in a black box.
      </Text>
      <LibraryModal.ActionButton>Close</LibraryModal.ActionButton>
    </Modal>
  );
}
