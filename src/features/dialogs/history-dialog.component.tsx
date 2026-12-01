import { type HistoryEntry, totalsByWinner } from "@/stores/history.store";
import { Modal } from "./modal.component";
import { formatEnded, levelName, plural } from "./result-text.utils";

interface HistoryDialogProps {
  entries: readonly HistoryEntry[];
  onAskClear: () => void;
  onClose: () => void;
}

function resultText(e: HistoryEntry): string {
  if (!e.finished) return "Not finished";
  const how =
    e.how === "borne off"
      ? levelName(e.level)
      : e.how === "resigned"
        ? `resigned, ${levelName(e.level).toLowerCase()}`
        : "double declined";
  return `${e.winnerName} won — ${how}`;
}

/** All recorded games, newest first, with wins and points per player. */
export function HistoryDialog({ entries, onAskClear, onClose }: HistoryDialogProps) {
  const list = entries.slice().reverse();
  const totals = totalsByWinner(list);
  return (
    <Modal title="Game history" onClose={onClose}>
      {totals.length > 0 && (
        <p data-testid="totals">
          {totals.map((t, i) => (
            <span key={t.name}>
              {i > 0 && " · "}
              <b>{t.name}</b>: {plural(t.wins, "win")}, {t.points} pts
            </span>
          ))}
        </p>
      )}
      {list.length ? (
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
              {list.map((e) => (
                <tr key={e.n}>
                  <td className="n">{e.n}</td>
                  <td>{formatEnded(e.end)}</td>
                  <td>
                    {e.names[0]} vs {e.names[1]}
                  </td>
                  <td>{resultText(e)}</td>
                  <td className="n">{e.rounds}</td>
                  <td className="n">{e.finished ? e.points : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No games yet. Finished and abandoned games appear here.</p>
      )}
      <div className="row">
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
        {list.length > 0 && (
          <button type="button" className="sm" onClick={onAskClear}>
            Clear history
          </button>
        )}
      </div>
    </Modal>
  );
}
