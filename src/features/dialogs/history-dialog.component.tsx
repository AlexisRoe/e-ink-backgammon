import { useState } from "react";
import { BLACK, WHITE } from "@/engine/position.utils";
import { Chip } from "@/features/panel/icons.component";
import {
  type HistoryEntry,
  totalsByWinner,
  visibleHistory,
  winStats,
} from "@/stores/history.store";
import { Modal } from "./modal.component";
import { formatEnded, historyResultText, plural } from "./result-text.utils";

/** Props of {@link HistoryDialog}. */
interface HistoryDialogProps {
  /** Recorded games, oldest first. */
  entries: readonly HistoryEntry[];
  /** Current player names, used to label the wins per colour. */
  names: readonly [string, string];
  /** Asks to confirm clearing the history. */
  onAskClear: () => void;
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * Recorded games, newest first, with wins and points per player. Shows only
 * fully played games until "Show all games" is switched on.
 */
export function HistoryDialog({ entries, names, onAskClear, onClose }: HistoryDialogProps) {
  const [showAll, setShowAll] = useState(false);
  const visible = visibleHistory(entries, showAll);
  const newestFirst = visible.slice().reverse();
  const totals = totalsByWinner(newestFirst);
  const stats = winStats(visible);

  return (
    <Modal title="Game history" onClose={onClose} list>
      <p className="stats" data-testid="stats">
        {showAll ? (
          <>
            Games: <b>{visible.length}</b> ({stats.completed} completed,{" "}
            {visible.length - stats.completed} not finished)
          </>
        ) : (
          <>
            Fully played games: <b>{stats.completed}</b>
          </>
        )}{" "}
        · <Chip player={WHITE} /> {names[WHITE]}: <b>{plural(stats.wins[WHITE], "win")}</b> ·{" "}
        <Chip player={BLACK} /> {names[BLACK]}: <b>{plural(stats.wins[BLACK], "win")}</b>
      </p>
      {totals.length > 0 && (
        <p data-testid="totals">
          {totals.map((total, i) => (
            <span key={total.name}>
              {i > 0 && " · "}
              <b>{total.name}</b>: {plural(total.wins, "win")}, {total.points} pts
            </span>
          ))}
        </p>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={showAll}
          onChange={(event) => setShowAll(event.target.checked)}
        />
        Show all games
      </label>
      {newestFirst.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th className="n">#</th>
                <th>Ended</th>
                <th>Players</th>
                <th>Result</th>
                <th className="n">Rounds</th>
                <th className="n">Pts</th>
              </tr>
            </thead>
            <tbody>
              {newestFirst.map((entry) => (
                <tr key={entry.n}>
                  <td className="n">{entry.n}</td>
                  <td>{formatEnded(entry.end)}</td>
                  <td>
                    {entry.names[WHITE]} vs {entry.names[BLACK]}
                  </td>
                  <td>{historyResultText(entry)}</td>
                  <td className="n">{entry.rounds}</td>
                  <td className="n">{entry.finished ? entry.points : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          {entries.length
            ? "No fully played games yet."
            : "No games yet. Finished and abandoned games appear here."}
        </p>
      )}
      <div className="row">
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
        {entries.length > 0 && (
          <button type="button" className="sm" onClick={onAskClear}>
            Clear history
          </button>
        )}
      </div>
    </Modal>
  );
}
