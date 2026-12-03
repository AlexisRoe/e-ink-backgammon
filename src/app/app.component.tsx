import { useCallback, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import type { Player } from "@/engine/backgammon.types";
import type { TargetOption, Targets } from "@/engine/game.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { isComplete, isUntouched, routeGroups, sources, targetsFor } from "@/engine/turn.utils";
import { Board } from "@/features/board/board.component";
import { decideTap } from "@/features/board/board-tap.utils";
import type { DialogState, RouteChoice } from "@/features/dialogs/dialog.types";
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
import { rollDie } from "@/features/dice/random-die.utils";
import { useRollAnimation } from "@/features/dice/roll-animation.hook";
import { type PanelAction, panelDice, panelView } from "@/features/panel/panel-view.utils";
import { PlayerPanel } from "@/features/panel/player-panel.component";
import { usePwaAutoUpdate } from "@/hooks/pwa-update.hook";
import { useStableCallback } from "@/hooks/stable-callback.hook";
import { useThemeEffect } from "@/hooks/theme.hook";
import { useViewport } from "@/hooks/viewport.hook";
import { useGameStore } from "@/stores/game.store";
import { useHistoryStore } from "@/stores/history.store";
import { type SettingsData, useSettingsStore } from "@/stores/settings.store";

/** Point number as seen by `persp`. */
function viewPoint(to: number | "off", persp: Player): string {
  if (to === "off") return "off";
  return String(persp === WHITE ? to : 25 - to);
}

const NO_TARGETS: Targets = {};

/** The game screen: two player rails around the board, plus dialogs. */
export function App() {
  usePwaAutoUpdate();
  const viewport = useViewport();
  const settings = useSettingsStore();
  const { portrait, layoutKey } = viewport;
  const historyEntries = useHistoryStore((s) => s.entries);
  const { game, seqs, maxLen, sel } = useGameStore(
    useShallow((s) => ({ game: s.game, seqs: s.seqs, maxLen: s.maxLen, sel: s.sel })),
  );
  const actions = useGameStore.getState();
  const anim = useRollAnimation(settings.anim);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  useThemeEffect(settings.theme);

  // Show the result whenever a game ends (and on start when the last game is over).
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-open only for a new game id
  useEffect(() => {
    if (game.phase === "over") setDialog({ kind: "over" });
  }, [game.phase, game.id]);

  const close = useCallback(() => setDialog(null), []);
  const moving = game.phase === "moving" && !anim.animating;
  const srcs = useMemo(
    () => (game.phase === "moving" ? sources(seqs, game.played) : new Set<string>()),
    [game.phase, seqs, game.played],
  );
  const targets = useMemo(
    () => (sel === null ? {} : targetsFor(seqs, game.played, sel)),
    [seqs, game.played, sel],
  );

  const startNew = () => {
    actions.startNew();
    setDialog(null);
  };

  const askNew = () => {
    if (game.phase === "over" || isUntouched(game)) startNew();
    else setDialog({ kind: "askNew" });
  };

  const onPanelAction = useStableCallback((a: PanelAction, p: Player) => {
    if (anim.animating) return;
    switch (a) {
      case "open": {
        const v = rollDie();
        anim.play([p], [1], [[v]], () => useGameStore.getState().applyOpeningDie(p, v));
        break;
      }
      case "roll": {
        const x = rollDie();
        const y = rollDie();
        anim.play([game.turn], [2], [[x, y]], () => useGameStore.getState().applyRoll(x, y));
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
      case "new":
        startNew();
        break;
    }
  });
  const onMenu = useCallback(() => setDialog({ kind: "menu" }), []);

  const chooseAndMove = (opts: TargetOption[]) => {
    const groups = routeGroups(opts);
    const first = opts[0];
    if (!first) return;
    if (groups.length === 1) {
      actions.doMoves(first.moves);
      return;
    }
    const persp = game.turn;
    const routes: RouteChoice[] = groups.map((gr) => ({
      moves: gr.moves,
      via: gr.moves
        .slice(0, -1)
        .map((m) => viewPoint(m.to, persp))
        .join(", "),
      hits: gr.hits.map((t) => viewPoint(t, persp)).join(", "),
    }));
    setDialog({ kind: "route", routes });
  };

  const onBoardTap = useStableCallback((r: number | "bar" | "off" | null) => {
    if (game.phase !== "moving" || anim.animating || isComplete(game, maxLen)) return;
    const act = decideTap(r, sel, targets, srcs);
    if (act.type === "move") chooseAndMove(act.options);
    else if (act.type === "select") actions.select(act.src);
  });

  const saveSettings = (data: SettingsData) => {
    useSettingsStore.getState().save(data);
    useGameStore.getState().renamePlayers(data.names);
    setDialog(null);
  };

  const panel = (p: Player) => {
    const dice = panelDice(game, p);
    return (
      <PlayerPanel
        key={`p${p}`}
        player={p}
        name={game.names[p]}
        view={panelView(game, p, settings.cube)}
        dice={dice}
        dieCount={isUntouched(game) ? 1 : dice.length}
        flip={settings.flip && p === BLACK}
        portrait={portrait}
        animating={anim.animating}
        frame={anim.frames[p]}
        onAction={onPanelAction}
        onMenu={onMenu}
      />
    );
  };

  const board = (
    <Board
      key="board"
      game={game}
      sel={sel}
      targets={moving ? targets : NO_TARGETS}
      sources={srcs}
      moving={moving}
      cubeEnabled={settings.cube}
      showTargets={settings.hints}
      portrait={portrait}
      layoutKey={layoutKey}
      onTap={onBoardTap}
    />
  );

  return (
    <>
      <main className={`app ${portrait ? "vb" : "hb"}`}>
        {portrait ? [panel(WHITE), board, panel(BLACK)] : [panel(BLACK), board, panel(WHITE)]}
      </main>
      {dialog?.kind === "menu" && (
        <MenuDialog
          game={game}
          onNew={askNew}
          onHistory={() => setDialog({ kind: "history" })}
          onSettings={() => setDialog({ kind: "settings" })}
          onRules={() => setDialog({ kind: "rules" })}
          onResign={(p) => {
            setDialog(null);
            actions.resign(p);
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "askNew" && <ConfirmNewDialog onNew={startNew} onClose={close} />}
      {dialog?.kind === "over" && (
        <GameOverDialog
          game={game}
          onNew={startNew}
          onHistory={() => setDialog({ kind: "history" })}
          onClose={close}
        />
      )}
      {dialog?.kind === "history" && (
        <HistoryDialog
          entries={historyEntries}
          names={settings.names}
          onAskClear={() => setDialog({ kind: "askClear" })}
          onClose={close}
        />
      )}
      {dialog?.kind === "askClear" && (
        <ConfirmClearDialog
          onClear={() => {
            useHistoryStore.getState().clear();
            setDialog(null);
          }}
          onCancel={() => setDialog({ kind: "history" })}
        />
      )}
      {dialog?.kind === "settings" && (
        <SettingsDialog settings={settings} onSave={saveSettings} onClose={close} />
      )}
      {dialog?.kind === "rules" && <RulesDialog onClose={close} />}
      {dialog?.kind === "route" && (
        <RouteDialog
          routes={dialog.routes}
          onChoose={(r) => {
            setDialog(null);
            actions.doMoves(r.moves);
          }}
          onClose={close}
        />
      )}
    </>
  );
}
