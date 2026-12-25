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
  /** Build shown in the about section (injectable for tests). */
  buildInfo?: BuildInfo;
}

/** Application name, version, build time and commit of the running build. */
export function AboutInfo({ info }: { info: BuildInfo }) {
  return (
    <dl className="about" aria-label="About">
      <dt>Application</dt>
      <dd>{info.title}</dd>
      <dt>Version</dt>
      <dd>{info.version}</dd>
      <dt>Built</dt>
      <dd>
        <time dateTime={info.builtAt}>{formatBuildTime(info.builtAt)}</time>
      </dd>
      <dt>Commit</dt>
      <dd>
        {isSha(info.commit) ? (
          <a
            href={`${info.repository}/commit/${info.commit}`}
            target="_blank"
            rel="noopener noreferrer"
            title={info.commit}
          >
            {info.commit.slice(0, SHORT_SHA_LENGTH)}
          </a>
        ) : (
          info.commit
        )}
      </dd>
    </dl>
  );
}

/** Props of {@link Checkbox}. */
interface CheckboxProps {
  /** Text next to the box. */
  label: string;
  /** Checked state. */
  checked: boolean;
  /** Called with the new state. */
  onChange: (checked: boolean) => void;
}

/** A labelled checkbox. */
function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />{" "}
      {label}
    </label>
  );
}

/** Props of {@link RadioGroup}. */
interface RadioGroupProps<Value> {
  /** Name shared by the radio buttons. */
  name: string;
  /** Text in front of the options. */
  legend: string;
  /** The options in display order. */
  options: readonly RadioOption<Value>[];
  /** Chosen value. */
  value: Value;
  /** Called with the newly chosen value. */
  onChange: (value: Value) => void;
  /** Puts the legend on its own line above the options. */
  stacked?: boolean;
}

/** Radio buttons for one choice out of a few. */
function RadioGroup<Value extends string | number>({
  name,
  legend,
  options,
  value,
  onChange,
  stacked = false,
}: RadioGroupProps<Value>) {
  return (
    <fieldset className={stacked ? "stacked" : undefined}>
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            aria-label={option.spokenLabel}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />{" "}
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

/** Player names, game options, theme and build information. */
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
    <Checkbox
      label={label}
      checked={form[field]}
      onChange={(checked) => edit({ [field]: checked })}
    />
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

  return (
    <Modal title="Settings" onClose={onClose} wide>
      <div className="cols">
        <section aria-labelledby="set-players">
          <h3 id="set-players">Players</h3>
          <label>
            <Chip player={WHITE} />
            <input
              type="text"
              maxLength={NAME_MAX_LENGTH}
              value={form.names[WHITE]}
              onChange={(event) => editName(WHITE, event.target.value)}
              aria-label="White player name"
            />
          </label>
          <label>
            <Chip player={BLACK} />
            <input
              type="text"
              maxLength={NAME_MAX_LENGTH}
              value={form.names[BLACK]}
              onChange={(event) => editName(BLACK, event.target.value)}
              aria-label="Black player name"
            />
          </label>
          <h3>Rules</h3>
          {toggle("cube", "Use the doubling cube")}
          {toggle("jacoby", "Jacoby rule (gammons only count once the cube is turned)")}
          {toggle(
            "exactBearOff",
            "Bear off only with the exact number (applies from the next game)",
          )}
        </section>
        <section aria-labelledby="set-display">
          <h3 id="set-display">Board and display</h3>
          <div className="choices">
            <RadioGroup
              name="theme"
              legend="Theme"
              options={THEME_OPTIONS}
              value={form.theme}
              onChange={(theme) => edit({ theme })}
            />
            <RadioGroup
              name="no-move-seconds"
              legend="Hand over when no move is possible"
              options={NO_MOVE_OPTIONS}
              value={form.noMoveSeconds}
              onChange={(noMoveSeconds) => edit({ noMoveSeconds })}
              stacked
            />
          </div>
          <div className="toggles">
            {toggle("hints", "Show possible moves of a selected checker")}
            {toggle("pointNumbers", "Show numbers below field")}
            {toggle("anim", "Dice roll animation")}
            {toggle("flip", "Turn Black’s side upside down (face-to-face play)")}
          </div>
        </section>
      </div>
      <div className="row">
        <button type="button" className="pri" onClick={save}>
          Save
        </button>
        <button type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
      <AboutInfo info={buildInfo} />
    </Modal>
  );
}
