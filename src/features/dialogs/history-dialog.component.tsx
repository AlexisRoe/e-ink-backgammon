import { Button, Checkbox, Flex, Modal as LibraryModal, Table, Text } from "e-ink-ui-lib";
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
    <Modal title="Game history" onClose={onClose} size="xl">
      <Text className="stats" data-testid="stats">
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
      </Text>
      {totals.length > 0 && (
        <Text data-testid="totals">
          {totals.map((total, i) => (
            <span key={total.name}>
              {i > 0 && " · "}
              <b>{total.name}</b>: {plural(total.wins, "win")}, {total.points} pts
            </span>
          ))}
        </Text>
      )}
      <Flex justify="space-between" align="center">
        <Checkbox checked={showAll} onChange={setShowAll}>
          Show all games
        </Checkbox>
        {entries.length > 0 && (
          <Button.Outlined size="sm" onClick={onAskClear}>
            Clear history
          </Button.Outlined>
        )}
      </Flex>
      <Table wrap stickyHeader className="history">
        <Table.Head>
          <Table.HeaderCell className="n">#</Table.HeaderCell>
          <Table.HeaderCell>Ended</Table.HeaderCell>
          <Table.HeaderCell>Players</Table.HeaderCell>
          <Table.HeaderCell>Result</Table.HeaderCell>
          <Table.HeaderCell className="n">Rounds</Table.HeaderCell>
          <Table.HeaderCell className="n">Pts</Table.HeaderCell>
        </Table.Head>
        <Table.Body
          emptyLabel={
            entries.length
              ? "No fully played games yet."
              : "No games yet. Finished and abandoned games appear here."
          }
        >
          {newestFirst.map((entry) => (
            <Table.Row key={entry.n} selectable={false}>
              <Table.Cell className="n">{entry.n}</Table.Cell>
              <Table.Cell>{formatEnded(entry.end)}</Table.Cell>
              <Table.Cell>
                {entry.names[WHITE]} vs {entry.names[BLACK]}
              </Table.Cell>
              <Table.Cell>{historyResultText(entry)}</Table.Cell>
              <Table.Cell className="n">{entry.rounds}</Table.Cell>
              <Table.Cell className="n">{entry.finished ? entry.points : "—"}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <LibraryModal.ActionButton>Close</LibraryModal.ActionButton>
    </Modal>
  );
}
