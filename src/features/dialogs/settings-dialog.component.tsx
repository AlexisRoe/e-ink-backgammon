import {
  Checkbox,
  Input,
  Modal as LibraryModal,
  Link,
  RadioInput,
  Table,
  Tabs,
} from "e-ink-ui-lib";
import { useState } from "react";
import { NAME_MAX_LENGTH, NO_MOVE_SECONDS, type NoMoveSeconds } from "@/config/app.config";
import { BUILD_INFO, type BuildInfo } from "@/config/build-info.config";
import type { Player } from "@/engine/backgammon.types";
import { BLACK, WHITE } from "@/engine/position.utils";
import { Chip } from "@/features/panel/icons.component";
import { DEFAULT_NAMES, type SettingsData, type Theme } from "@/stores/settings.store";
import { formatBuildTime, isSha, SHORT_SHA_LENGTH } from "./build-info.utils";
import { Modal } from "./modal.component";

/** Settings fields that are on/off switches. */
type BooleanSetting =
  "anim" | "cube" | "jacoby" | "flip" | "hints" | "pointNumbers" | "exactBearOff";

/** One option of a {@link RadioGroup}. */
interface RadioOption<Value> {
  /** Value the option stands for. */
  value: Value;
  /** Text next to the button. */
  label: string;
  /** Full name for screen readers when the text is abbreviated. */
  spokenLabel?: string;
}

/** Theme choices. */
const THEME_OPTIONS: readonly RadioOption<Theme>[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Radio option of a waiting time before the handover. */
function secondsOption(seconds: NoMoveSeconds): RadioOption<NoMoveSeconds> {
  if (seconds === 0) return { value: seconds, label: "Immediately" };

  return {
    value: seconds,
    label: `${seconds} s`,
    spokenLabel: seconds === 1 ? "1 second" : `${seconds} seconds`,
  };
}

/** Choices for the waiting time before the handover. */
const NO_MOVE_OPTIONS: readonly RadioOption<NoMoveSeconds>[] = NO_MOVE_SECONDS.map(secondsOption);

/** Props of {@link SettingsDialog}. */
interface SettingsDialogProps {
  /** Current settings, the starting values of the form. */
  settings: SettingsData;
  /** Saves the edited settings. */
  onSave: (data: SettingsData) => void;
  /** Closes without saving. */
  onClose: () => void;
  /** Build shown on the About tab (injectable for tests). */
  buildInfo?: BuildInfo;
}

/** Application name, version, build time and commit of the running build, one per row. */
export function AboutInfo({ info }: { info: BuildInfo }) {
  return (
    <Table wrap className="compact about">
      <Table.Body>
        <Table.Row selectable={false}>
          <Table.Cell>Application</Table.Cell>
          <Table.Cell>{info.title}</Table.Cell>
        </Table.Row>
        <Table.Row selectable={false}>
          <Table.Cell>Version</Table.Cell>
          <Table.Cell>{info.version}</Table.Cell>
        </Table.Row>
        <Table.Row selectable={false}>
          <Table.Cell>Built</Table.Cell>
          <Table.Cell>
            <time dateTime={info.builtAt}>{formatBuildTime(info.builtAt)}</time>
          </Table.Cell>
        </Table.Row>
        <Table.Row selectable={false}>
          <Table.Cell>Commit</Table.Cell>
          <Table.Cell>
            {isSha(info.commit) ? (
              <Link external href={`${info.repository}/commit/${info.commit}`} title={info.commit}>
                {info.commit.slice(0, SHORT_SHA_LENGTH)}
              </Link>
            ) : (
              info.commit
            )}
          </Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  );
}

/** Props of {@link RadioGroup}. */
interface RadioGroupProps<Value> {
  /** Text above the options. */
  label: string;
  /** The options in display order. */
  options: readonly RadioOption<Value>[];
  /** Chosen value. */
  value: Value;
  /** Called with the newly chosen value. */
  onChange: (value: Value) => void;
}

/** Radio buttons for one choice out of a few; the library only knows text values. */
function RadioGroup<Value extends string | number>({
  label,
  options,
  value,
  onChange,
}: RadioGroupProps<Value>) {
  /** Reports the option that belongs to the chosen text value. */
  const choose = (chosen: string) => {
    const option = options.find((candidate) => String(candidate.value) === chosen);

    if (option) onChange(option.value);
  };

  return (
    <RadioInput.Group
      label={label}
      orientation="horizontal"
      value={String(value)}
      onChange={choose}
    >
      {options.map((option) => (
        <RadioInput key={option.value} value={String(option.value)} aria-label={option.spokenLabel}>
          {option.label}
        </RadioInput>
      ))}
    </RadioInput.Group>
  );
}

/** Player names, game options, theme and build information, grouped into tabs. */
export function SettingsDialog({
  settings,
  onSave,
  onClose,
  buildInfo = BUILD_INFO,
}: SettingsDialogProps) {
  const [form, setForm] = useState<SettingsData>({
    names: settings.names,
    anim: settings.anim,
    cube: settings.cube,
    jacoby: settings.jacoby,
    flip: settings.flip,
    theme: settings.theme,
    hints: settings.hints,
    pointNumbers: settings.pointNumbers,
    exactBearOff: settings.exactBearOff,
    noMoveSeconds: settings.noMoveSeconds,
  });

  /** Changes some form fields. */
  const edit = (patch: Partial<SettingsData>) => setForm((current) => ({ ...current, ...patch }));

  /** Changes one player's name. */
  const editName = (player: Player, name: string) =>
    setForm((current) => {
      const names: [string, string] = [current.names[WHITE], current.names[BLACK]];
      names[player] = name;

      return { ...current, names };
    });

  /** A checkbox bound to the boolean form field `field`. */
  const toggle = (field: BooleanSetting, label: string) => (
    <Checkbox checked={form[field]} onChange={(checked) => edit({ [field]: checked })}>
      {label}
    </Checkbox>
  );

  /** Saves the form; empty names fall back to the defaults. */
  const save = () =>
    onSave({
      ...form,
      names: [
        form.names[WHITE].trim() || DEFAULT_NAMES[WHITE],
        form.names[BLACK].trim() || DEFAULT_NAMES[BLACK],
      ],
    });

  /** The name input of one player. */
  const nameField = (player: Player, label: string) => (
    <Input
      className="name-field"
      maxLength={NAME_MAX_LENGTH}
      value={form.names[player]}
      onChange={(name) => editName(player, name)}
      aria-label={label}
    >
      <Chip player={player} />
    </Input>
  );

  return (
    <Modal title="Settings" onClose={onClose} onAccept={save} size="xl">
      <Tabs keepMounted label="Settings groups">
        <Tabs.Item id="players">Players</Tabs.Item>
        <Tabs.Item id="rules">Rules</Tabs.Item>
        <Tabs.Item id="play">Gameplay</Tabs.Item>
        <Tabs.Item id="display">Display</Tabs.Item>
        <Tabs.Item id="about">About</Tabs.Item>
        <Tabs.Content id="players">
          {nameField(WHITE, "White player name")}
          {nameField(BLACK, "Black player name")}
          {toggle("flip", "Turn Black’s side upside down (face-to-face play)")}
        </Tabs.Content>
        <Tabs.Content id="rules">
          {toggle("cube", "Use the doubling cube")}
          {toggle("jacoby", "Jacoby rule (gammons only count once the cube is turned)")}
          {toggle(
            "exactBearOff",
            "Bear off only with the exact number (applies from the next game)",
          )}
        </Tabs.Content>
        <Tabs.Content id="play">
          {toggle("hints", "Show possible moves of a selected checker")}
          {toggle("anim", "Dice roll animation")}
          <RadioGroup
            label="Hand over when no move is possible"
            options={NO_MOVE_OPTIONS}
            value={form.noMoveSeconds}
            onChange={(noMoveSeconds) => edit({ noMoveSeconds })}
          />
        </Tabs.Content>
        <Tabs.Content id="display">
          <RadioGroup
            label="Theme"
            options={THEME_OPTIONS}
            value={form.theme}
            onChange={(theme) => edit({ theme })}
          />
          {toggle("pointNumbers", "Show numbers below field")}
        </Tabs.Content>
        <Tabs.Content id="about">
          <AboutInfo info={buildInfo} />
        </Tabs.Content>
      </Tabs>
      <LibraryModal.CloseButton>Cancel</LibraryModal.CloseButton>
      <LibraryModal.ActionButton>Save</LibraryModal.ActionButton>
    </Modal>
  );
}
