import { useEffect, useState } from "react";
import { REPO_URL, AGENCY_URL } from "../lib/i18n";
import { useApp } from "./ctx";
import { Icon } from "./icons";
import { ConfirmButton, Modal, Toggle } from "./ui";

type InstallEvent = Event & { prompt: () => Promise<void> };

let deferred: InstallEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
  });
}

export function Settings({ onClose }: { onClose: () => void }) {
  const { t, pos } = useApp();
  const { state, dispatch } = pos;
  const [canInstall, setCanInstall] = useState(!!deferred);
  useEffect(() => {
    const id = setInterval(() => setCanInstall(!!deferred), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Modal onClose={onClose} title={t.settingsTitle} className="settings">
      <div className="toggles">
        <Toggle label={t.taxToggle} checked={state.settings.taxRate > 0} onChange={(v) => dispatch({ type: "settings", value: { taxRate: v ? 0.1 : 0 } })} />
        <Toggle label={t.serviceToggle} checked={state.settings.serviceRate > 0} onChange={(v) => dispatch({ type: "settings", value: { serviceRate: v ? 0.05 : 0 } })} />
        <Toggle label={t.ojolMarkup} checked={state.settings.ojolMarkup > 0} onChange={(v) => dispatch({ type: "settings", value: { ojolMarkup: v ? 0.2 : 0 } })} />
      </div>
      <p className="hint">{t.settingsNote}</p>

      <h3>{t.install}</h3>
      <p className="muted small">{t.installNote}</p>
      {canInstall && (
        <button
          className="btn"
          onClick={async () => {
            await deferred?.prompt();
            deferred = null;
            setCanInstall(false);
          }}
        >
          <Icon.register size={16} /> {t.install}
        </button>
      )}

      <h3>{t.shortcuts}</h3>
      <ul className="shortcuts">
        {t.shortcutList.map((s) => {
          const [k, ...rest] = s.split(" ");
          return (
            <li key={s}>
              <kbd>{k}</kbd> {rest.join(" ")}
            </li>
          );
        })}
      </ul>

      <div className="settings-foot">
        <ConfirmButton
          className="btn btn-ghost danger"
          confirmLabel={t.resetConfirm}
          onConfirm={() => {
            dispatch({ type: "reset", now: Date.now() });
            onClose();
          }}
        >
          <Icon.trash size={16} /> {t.resetDemo}
        </ConfirmButton>
        <div className="links">
          <a href={AGENCY_URL} target="_blank" rel="noreferrer">
            {t.about}
          </a>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            {t.repo}
          </a>
        </div>
      </div>
    </Modal>
  );
}
