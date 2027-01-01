import { fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "e-ink-ui-lib/testing";
import { HISTORY_STORAGE_KEY } from "@/storage/storage.constants";
import { type HistoryEntry, useHistoryStore } from "@/stores/history.store";
import { HistoryDialog } from "./history-dialog.component";

const borneOff: HistoryEntry = {
  n: 1,
  start: 0,
  end: 1,
  names: ["Ann", "Bob"],
  finished: true,
  winner: 0,
  winnerName: "Ann",
  level: 1,
  how: "borne off",
  points: 1,
  cube: 1,
  turns: 10,
  rounds: 5,
};
const resigned: HistoryEntry = {
  ...borneOff,
  n: 2,
  how: "resigned",
  winner: 1,
  winnerName: "Bob",
};
const declined: HistoryEntry = { ...borneOff, n: 3, how: "double declined", level: 0 };
const abandoned: HistoryEntry = {
  ...borneOff,
  n: 4,
  finished: false,
  winner: -1,
  winnerName: "",
  level: 0,
  how: "",
  points: 0,
};

function open(entries: readonly HistoryEntry[]) {
  renderWithProviders(
    <HistoryDialog
      entries={entries}
      names={["Ann", "Bob"]}
      onAskClear={vi.fn()}
      onClose={vi.fn()}
    />,
  );
}

const toggle = () => screen.getByRole("checkbox", { name: "Show all games" });
/** Running numbers of the listed games, top to bottom. */
const listed = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.querySelector("td")?.textContent);

describe("HistoryDialog", () => {
  it("lists and counts only fully played games until all are shown", () => {
    const { n: _n, ...first } = borneOff;
    useHistoryStore.getState().add(first);
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    open([borneOff, resigned, declined, abandoned]);

    expect(toggle()).not.toBeChecked();
    expect(listed()).toEqual(["1"]);
    expect(screen.getByTestId("stats")).toHaveTextContent(
      "Fully played games: 1 · Ann: 1 win · Bob: 0 wins",
    );
    expect(screen.getByTestId("totals")).toHaveTextContent(/^Ann: 1 win, 1 pts$/);

    fireEvent.click(toggle());
    expect(listed()).toEqual(["4", "3", "2", "1"]);
    expect(screen.getByTestId("stats")).toHaveTextContent(
      "Games: 4 (3 completed, 1 not finished) · Ann: 2 wins · Bob: 1 win",
    );

    fireEvent.click(toggle());
    expect(listed()).toEqual(["1"]);
    expect(localStorage.getItem(HISTORY_STORAGE_KEY)).toBe(stored);
  });

  it("tells hidden games apart from an empty history and still offers to clear them", () => {
    open([resigned]);
    expect(screen.getByText("No fully played games yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear history" })).toBeInTheDocument();
  });

  it("has nothing to clear without games", () => {
    open([]);
    expect(screen.getByText(/^No games yet/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear history" })).toBeNull();
  });
});
