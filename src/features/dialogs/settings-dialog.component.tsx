import { useState } from "react";
import { NAME_MAX_LENGTH } from "@/config/app.config";
import { BUILD_INFO, type BuildInfo } from "@/config/build-info.config";
import { Chip } from "@/features/panel/icons.component";
import { DEFAULT_NAMES, type SettingsData, type Theme } from "@/stores/settings.store";
import { Modal } from "./modal.component";

interface SettingsDialogProps {
  settings: SettingsData;
  onSave: (data: SettingsData) => void;
  onClose: () => void;
  buildInfo?: BuildInfo;
}

/** Build time in the device locale, or the raw value if it cannot be parsed. */
export function formatBuildTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** True for a full or short hex git SHA. */
function isSha(s: string): boolean {
  return /^[0-9a-f]{7,40}$/.test(s);
}

/** Application name, version, build time and commit of the running build. */
export function AboutInfo({ info }: { info: BuildInfo }) {
  const short = info.commit.slice(0, 7);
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
            {short}
          </a>
        ) : (
          info.commit
        )}
      </dd>
    </dl>
  );
}

/** Player names, game options, theme and build information. */
export function SettingsDialog({
  settings,
  onSave,
  onClose,
  buildInfo = BUILD_INFO,
}: SettingsDialogProps) {
  const [n0, setN0] = useState(settings.names[0]);
  const [n1, setN1] = useState(settings.names[1]);
  const [anim, setAnim] = useState(settings.anim);
  const [cube, setCube] = useState(settings.cube);
  const [jacoby, setJacoby] = useState(settings.jacoby);
  const [flip, setFlip] = useState(settings.flip);
  const [theme, setTheme] = useState<Theme>(settings.theme);
  const [hints, setHints] = useState(settings.hints);
  const [exactBearOff, setExactBearOff] = useState(settings.exactBearOff);
  const [landscape, setLandscape] = useState(settings.landscape);

  const save = () =>
    onSave({
      names: [n0.trim() || DEFAULT_NAMES[0], n1.trim() || DEFAULT_NAMES[1]],
      anim,
      cube,
      jacoby,
      flip,
      theme,
      hints,
      exactBearOff,
      landscape,
    });

  const check = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label>
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} /> {label}
    </label>
  );

  return (
    <Modal title="Settings" onClose={onClose} wide>
      <div className="cols">
        <section aria-labelledby="set-players">
          <h3 id="set-players">Players</h3>
          <label>
            <Chip player={0} />
            <input
              type="text"
              maxLength={NAME_MAX_LENGTH}
              value={n0}
              onChange={(e) => setN0(e.target.value)}
              aria-label="White player name"
            />
          </label>
          <label>
            <Chip player={1} />
            <input
              type="text"
              maxLength={NAME_MAX_LENGTH}
              value={n1}
              onChange={(e) => setN1(e.target.value)}
              aria-label="Black player name"
            />
          </label>
          <h3>Rules</h3>
          {check("Use the doubling cube", cube, setCube)}
          {check("Jacoby rule (gammons only count once the cube is turned)", jacoby, setJacoby)}
          {check(
            "Bear off only with the exact number (applies from the next game)",
            exactBearOff,
            setExactBearOff,
          )}
        </section>
        <section className="stack" aria-labelledby="set-display">
          <h3 id="set-display">Board and display</h3>
          <fieldset className="theme">
            <legend>Theme</legend>
            <label>
              <input
                type="radio"
                name="theme"
                value="light"
                checked={theme === "light"}
                onChange={() => setTheme("light")}
              />{" "}
              Light
            </label>
            <label>
              <input
                type="radio"
                name="theme"
                value="dark"
                checked={theme === "dark"}
                onChange={() => setTheme("dark")}
              />{" "}
              Dark
            </label>
          </fieldset>
          <div className="end">
            {check("Show possible moves of a selected checker", hints, setHints)}
            {check("Dice roll animation", anim, setAnim)}
            {check("Turn Black’s panel upside down (face-to-face play)", flip, setFlip)}
            {check("Always use the landscape layout", landscape, setLandscape)}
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
