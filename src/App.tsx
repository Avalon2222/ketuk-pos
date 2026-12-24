import { useCallback, useEffect, useMemo, useState } from "react";
import { AppCtx, type Ctx } from "./components/ctx";
import { Icon, Logo } from "./components/icons";
import { Orders } from "./components/Orders";
import { Register } from "./components/Register";
import { Reports } from "./components/Reports";
import { Settings } from "./components/Settings";
import { Stock } from "./components/Stock";
import { AGENCY_URL, initialLang, TEXT, type Lang, type Tab } from "./lib/i18n";
import { businessDay, usePos } from "./lib/store";
import { clock } from "./lib/time";

const TABS: Tab[] = ["register", "orders", "reports", "stock"];

function initialTab(): Tab {
  const h = window.location.hash.slice(1) as Tab;
  return TABS.includes(h) ? h : "register";
}

function initialTheme(): "light" | "dark" {
  const q = new URLSearchParams(window.location.search).get("theme");
  if (q === "dark" || q === "light") return q;
  try {
    const s = localStorage.getItem("ketuk-pos:theme");
    if (s === "dark" || s === "light") return s;
  } catch {
    /* abaikan */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function App() {
  const [now, setNow] = useState(() => Date.now());
  const [lang, setLang] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState(initialTheme);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const pos = usePos(now);
  const t = TEXT[lang];

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("ketuk-pos:lang", lang);
      localStorage.setItem("ketuk-pos:theme", theme);
    } catch {
      /* abaikan */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101513" : "#f5f3ee");
  }, [lang, theme]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", lang);
    url.hash = tab === "register" ? "" : tab;
    window.history.replaceState(null, "", url);
  }, [lang, tab]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const hash = () => setTab(initialTab());
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("hashchange", hash);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("hashchange", hash);
    };
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const today = businessDay(now);
  const ctx: Ctx = useMemo(() => ({ t, lang, now, pos, today, toast }), [t, lang, now, pos, today, toast]);

  const queueCount = Object.entries(pos.state.day.kitchen).filter(([id, s]) => s !== "done" && !pos.txs.find((x) => x.id === id)?.voided).length;
  const icons: Record<Tab, React.ReactNode> = {
    register: <Icon.register size={18} />,
    orders: <Icon.orders size={18} />,
    reports: <Icon.reports size={18} />,
    stock: <Icon.stock size={18} />,
  };

  return (
    <AppCtx.Provider value={ctx}>
      <div className="concept no-print">
        <span>{t.concept}</span>
        <a href={AGENCY_URL} target="_blank" rel="noreferrer">
          {t.conceptCta} →
        </a>
      </div>
      <header className="top no-print">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setTab("register");
            window.scrollTo({ top: 0 });
          }}
        >
          <Logo size={30} />
          <div>
            <strong>Ketuk</strong>
            <span>
              {t.cafe} · {t.city}
            </span>
          </div>
        </a>
        <nav className="tabs" aria-label="Ketuk">
          {TABS.map((x) => (
            <a
              key={x}
              href={x === "register" ? "#" : `#${x}`}
              className={tab === x ? "on" : ""}
              aria-current={tab === x ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                setTab(x);
              }}
            >
              {icons[x]}
              <span>{t.tabs[x]}</span>
              {x === "orders" && queueCount > 0 && <b className="badge">{queueCount}</b>}
            </a>
          ))}
        </nav>
        <div className="top-right">
          <span className={`net ${online ? "on" : "off"}`} title={online ? t.online : t.offline}>
            {online ? <Icon.wifi size={16} /> : <Icon.wifiOff size={16} />}
            <span className="net-label">{online ? t.online : t.offline}</span>
          </span>
          <time className="clock" dateTime={new Date(now).toISOString()}>
            {clock(now, lang)} <small>WIB</small>
          </time>
          <div className="lang" role="group" aria-label={t.langLabel}>
            <button className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => setLang("en")}>
              ENG
            </button>
            <button className={lang === "id" ? "on" : ""} aria-pressed={lang === "id"} onClick={() => setLang("id")}>
              ID
            </button>
          </div>
          <button className="icon-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? t.themeLight : t.themeDark} title={theme === "dark" ? t.themeLight : t.themeDark}>
            {theme === "dark" ? <Icon.sun size={18} /> : <Icon.moon size={18} />}
          </button>
          <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label={t.settings} title={t.settings}>
            <Icon.settings size={18} />
          </button>
        </div>
      </header>

      <main className={`main main-${tab}`}>
        {tab === "register" && <Register />}
        {tab === "orders" && <Orders />}
        {tab === "reports" && <Reports />}
        {tab === "stock" && <Stock />}
      </main>

      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </AppCtx.Provider>
  );
}
