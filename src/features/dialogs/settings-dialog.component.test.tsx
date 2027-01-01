import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders } from "e-ink-ui-lib/testing";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_NO_MOVE_SECONDS } from "@/config/app.config";
import type { SettingsData } from "@/stores/settings.store";
import { SettingsDialog } from "./settings-dialog.component";

const SETTINGS: SettingsData = {
  names: ["Anna", "Ben"],
  anim: true,
  cube: true,
  jacoby: false,
  flip: false,
  theme: "light",
  hints: true,
  pointNumbers: true,
  exactBearOff: false,
  noMoveSeconds: DEFAULT_NO_MOVE_SECONDS,
};
const TAB_NAMES = ["Players", "Rules", "Gameplay", "Display", "About"];

/** Renders the dialog and returns its callbacks. */
function setup() {
  const onSave = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(<SettingsDialog settings={SETTINGS} onSave={onSave} onClose={onClose} />);

  return { onSave, onClose };
}

const tab = (name: string) => screen.getByRole("tab", { name });
const openTab = (name: string) => fireEvent.click(tab(name));

describe("SettingsDialog", () => {
  it("opens on the players and shows one group at a time", () => {
    setup();
    expect(screen.getAllByRole("tab").map((element) => element.textContent)).toEqual(TAB_NAMES);
    expect(tab("Players")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Players" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Use the doubling cube" })).toBeNull();

    openTab("Rules");
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    expect(screen.getByRole("checkbox", { name: "Use the doubling cube" })).toBeChecked();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("keeps every panel rendered, so the largest one sets the height", () => {
    setup();
    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(TAB_NAMES.length);
  });

  it.each(TAB_NAMES)("offers Save and Cancel on the tab %s", (name) => {
    setup();
    openTab(name);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("saves the changes of all tabs together", () => {
    const { onSave } = setup();
    fireEvent.change(screen.getByLabelText("White player name"), { target: { value: "Cleo" } });
    openTab("Rules");
    fireEvent.click(screen.getByRole("checkbox", { name: /Jacoby/ }));
    openTab("Gameplay");
    fireEvent.click(screen.getByRole("radio", { name: "1 second" }));
    openTab("Display");
    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));
    openTab("Players");
    expect(screen.getByLabelText("White player name")).toHaveValue("Cleo");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      ...SETTINGS,
      names: ["Cleo", "Ben"],
      jacoby: true,
      noMoveSeconds: 1,
      theme: "dark",
    });
  });

  it("discards all changes with Cancel", () => {
    const { onSave, onClose } = setup();
    openTab("Rules");
    fireEvent.click(screen.getByRole("checkbox", { name: /Jacoby/ }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("shows the build on the About tab", () => {
    setup();
    openTab("About");
    const about = screen.getByRole("tabpanel", { name: "About" });
    expect(within(about).getByText("Version")).toBeInTheDocument();
    expect(within(about).getByText("Commit")).toBeInTheDocument();
  });

  it("moves between the tabs with the keyboard", () => {
    setup();
    tab("Players").focus();
    fireEvent.keyDown(tab("Players"), { key: "ArrowRight" });
    expect(tab("Rules")).toHaveFocus();
    expect(tab("Rules")).toHaveAttribute("aria-selected", "true");
    expect(tab("Players")).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(tab("Rules"), { key: "End" });
    expect(tab("About")).toHaveFocus();
    fireEvent.keyDown(tab("About"), { key: "ArrowRight" });
    expect(tab("Players")).toHaveFocus();
    fireEvent.keyDown(tab("Players"), { key: "a" });
    expect(tab("Players")).toHaveAttribute("aria-selected", "true");
  });
});
