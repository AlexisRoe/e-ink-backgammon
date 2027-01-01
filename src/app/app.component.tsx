import { ModalProvider } from "e-ink-ui-lib";
import { useMemo } from "react";
import { OPENING_DICE_COUNT } from "@/engine/backgammon.constants";
import type { Player } from "@/engine/backgammon.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { isUntouched } from "@/engine/turn.utils";
import { Board } from "@/features/board/board.component";
import { type DialogFlip, DialogFlipContext } from "@/features/dialogs/dialog-flip.hook";
import { HistoryDialog } from "@/features/dialogs/history-dialog.component";
import { SettingsDialog } from "@/features/dialogs/settings-dialog.component";
import {
  ConfirmClearDialog,
  ConfirmNewDialog,
  GameOverDialog,
  MenuDialog,
  RouteDialog,
  RulesDialog,
} from "@/features/dialogs/simple-dialogs.component";
import { useRollAnimation } from "@/features/dice/roll-animation.hook";
import { panelDice, panelView } from "@/features/panel/panel-view.utils";
import { PlayerPanel } from "@/features/panel/player-panel.component";
import { usePwaAutoUpdate } from "@/hooks/pwa-update.hook";
import { useThemeEffect } from "@/hooks/theme.hook";
import { useViewport } from "@/hooks/viewport.hook";
import { useHistoryStore } from "@/stores/history.store";
import { useSettingsStore } from "@/stores/settings.store";
import { useGameController } from "./game-controller.hook";

/** The game screen: two player rails around the board, plus dialogs. */
export function App() {
  usePwaAutoUpdate();
  const { portrait, layoutKey } = useViewport();
  const settings = useSettingsStore();
  const historyEntries = useHistoryStore((state) => state.entries);
  const animation = useRollAnimation(settings.anim);
  const controller = useGameController(animation);
  const { game, dialog, dialogPlayer, openDialog, turnDialog, closeDialog } = controller;
  const dialogFlip = useMemo<DialogFlip>(
    () => ({
      flipped: settings.flip && dialogPlayer === BLACK,
      canTurn: settings.flip,
      turn: turnDialog,
    }),
    [settings.flip, dialogPlayer, turnDialog],
  );

  useThemeEffect(settings.theme);

  /** The rail of `player`: name, dice, buttons and messages. */
  const panel = (player: Player) => {
    const dice = panelDice(game, player);
    return (
      <PlayerPanel
        key={`p${player}`}
        player={player}
        name={game.names[player]}
        view={panelView(game, player, settings.cube, controller.countdown)}
        dice={dice}
        dieCount={isUntouched(game) ? OPENING_DICE_COUNT : dice.length}
        flip={settings.flip && player === BLACK}
        portrait={portrait}
        animating={animation.animating}
        frame={animation.frames[player]}
        onAction={controller.onPanelAction}
        onMenu={controller.onMenu}
      />
    );
  };

  const board = (
    <Board
      key="board"
      game={game}
      selected={controller.selected}
      selectedCount={controller.selectedCount}
      targets={controller.targets}
      sources={controller.sources}
      moving={controller.moving}
      cubeEnabled={settings.cube}
      showTargets={settings.hints}
      showNumbers={settings.pointNumbers}
      portrait={portrait}
      flipBlack={settings.flip}
      layoutKey={layoutKey}
      onTap={controller.onBoardTap}
    />
  );

  return (
    <>
      <main className={`app ${portrait ? "vb" : "hb"}`}>
        {portrait ? [panel(WHITE), board, panel(BLACK)] : [panel(BLACK), board, panel(WHITE)]}
      </main>
      <ModalProvider>
        <DialogFlipContext.Provider value={dialogFlip}>
          {dialog?.kind === "menu" && (
            <MenuDialog
              game={game}
              onNew={controller.askNew}
              onHistory={() => openDialog("history")}
              onSettings={() => openDialog("settings")}
              onRules={() => openDialog("rules")}
              onResign={controller.resign}
              onClose={closeDialog}
            />
          )}
          {dialog?.kind === "askNew" && (
            <ConfirmNewDialog onNew={controller.startNew} onClose={closeDialog} />
          )}
          {dialog?.kind === "over" && (
            <GameOverDialog
              game={game}
              onNew={controller.startNew}
              onHistory={() => openDialog("history")}
              onClose={closeDialog}
            />
          )}
          {dialog?.kind === "history" && (
            <HistoryDialog
              entries={historyEntries}
              names={settings.names}
              onAskClear={() => openDialog("askClear")}
              onClose={closeDialog}
            />
          )}
          {dialog?.kind === "askClear" && (
            <ConfirmClearDialog
              onClear={controller.clearHistory}
              onCancel={() => openDialog("history")}
            />
          )}
          {dialog?.kind === "settings" && (
            <SettingsDialog
              settings={settings}
              onSave={controller.saveSettings}
              onClose={closeDialog}
            />
          )}
          {dialog?.kind === "rules" && <RulesDialog onClose={closeDialog} />}
          {dialog?.kind === "route" && (
            <RouteDialog
              routes={dialog.routes}
              onChoose={controller.chooseRoute}
              onClose={closeDialog}
            />
          )}
        </DialogFlipContext.Provider>
      </ModalProvider>
    </>
  );
}
