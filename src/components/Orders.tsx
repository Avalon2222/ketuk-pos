import { useMemo, useRef, useState } from "react";
import { MENU_BY_ID, stationOf, type Station } from "../data/menu";
import { receiptText, optionSummary, waLink } from "../lib/messages";
import { rp } from "../lib/money";
import type { KitchenStatus } from "../lib/store";
import { clock, minutesBetween } from "../lib/time";
import type { Tx, VoidReason } from "../lib/types";
import { useApp } from "./ctx";
import { Icon } from "./icons";
import { Receipt } from "./Receipt";
import { Modal, printElement, Segmented } from "./ui";

const NEXT: Record<KitchenStatus, KitchenStatus> = { new: "making", making: "ready", ready: "done", done: "done" };

export function Orders() {
  const { t } = useApp();
  const [view, setView] = useState<"queue" | "history">("queue");
  return (
    <div className="page orders">
      <div className="page-head">
        <Segmented
          label={t.tabs.orders}
          value={view}
          onChange={setView}
          options={[
            { value: "queue", label: t.queue },
            { value: "history", label: t.history },
          ]}
        />
      </div>
      {view === "queue" ? <Queue /> : <History />}
    </div>
  );
}

function Queue() {
  const { t, lang, now, pos } = useApp();
  const { txs, state, dispatch } = pos;
  const [station, setStation] = useState<Station | "all">("all");
  const tickets = useMemo(
    () =>
      txs
        .filter((x) => !x.voided && state.day.kitchen[x.id] && state.day.kitchen[x.id] !== "done")
        .map((x) => ({
          tx: x,
          status: state.day.kitchen[x.id],
          lines: x.lines.filter((l) => station === "all" || stationOf(MENU_BY_ID[l.itemId]) === station),
        }))
        .filter((k) => k.lines.length > 0),
    [txs, state.day.kitchen, station],
  );
  const cols: KitchenStatus[] = ["new", "making", "ready"];

  return (
    <>
      <div className="queue-tools">
        <Segmented
          size="sm"
          label={t.stations.all}
          value={station}
          onChange={setStation}
          options={(["all", "bar", "dapur"] as const).map((s) => ({ value: s, label: t.stations[s] }))}
        />
      </div>
      <div className="kds">
        {cols.map((c) => {
          const list = tickets.filter((k) => k.status === c);
          return (
            <section key={c} className={`kds-col kds-${c}`} aria-label={t.kitchen[c]}>
              <h3>
                {t.kitchen[c]} <span className="count">{list.length}</span>
              </h3>
              {list.length === 0 && <p className="muted small">{t.queueEmpty}</p>}
              {list.map(({ tx, status, lines }) => {
                const age = minutesBetween(tx.at, now);
                return (
                  <article key={tx.id} className={`ticket${age >= 12 ? " late" : age >= 7 ? " slow" : ""}`}>
                    <header>
                      <strong>#{tx.no}</strong>
                      <span>
                        {tx.table ? t.tableN(tx.table) : t.orderTypeShort[tx.type]}
                        {tx.customer ? ` · ${tx.customer}` : ""}
                      </span>
                      <span className="age">
                        <Icon.clock size={13} /> {t.minutes(age)}
                      </span>
                    </header>
                    <ul>
                      {lines.map((l) => {
                        const opt = optionSummary(l.itemId, l.options, lang);
                        return (
                          <li key={l.key}>
                            <b>{l.qty}×</b> {MENU_BY_ID[l.itemId].name[lang]}
                            {opt && <small>{opt}</small>}
                            {l.note && <small className="note">“{l.note}”</small>}
                          </li>
                        );
                      })}
                    </ul>
                    <button className="btn btn-sm btn-block" onClick={() => dispatch({ type: "kitchen", id: tx.id, status: NEXT[status] })}>
                      {t.kitchenAction[status]}
                    </button>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}

function History() {
  const { t, lang, pos } = useApp();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Tx | null>(null);
  const list = useMemo(() => {
    const query = q.trim().toLowerCase().replace(/^#/, "");
    return [...pos.txs]
      .reverse()
      .filter((x) => {
        if (!query) return true;
        return (
          String(x.no) === query ||
          (x.customer ?? "").toLowerCase().includes(query) ||
          (x.table !== undefined && (`meja ${x.table}` === query || `table ${x.table}` === query || String(x.table) === query))
        );
      })
      .slice(0, 120);
  }, [pos.txs, q]);

  return (
    <>
      <label className="search wide">
        <Icon.search size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.historySearch} aria-label={t.historySearch} />
      </label>
      {list.length === 0 ? (
        <p className="empty">{t.historyEmpty}</p>
      ) : (
        <ul className="history">
          {list.map((x) => (
            <li key={x.id}>
              <button className={`hrow${x.voided ? " void" : ""}${x.source === "user" ? " mine" : ""}`} onClick={() => setOpen(x)}>
                <span className="h-no">#{x.no}</span>
                <span className="h-time">{clock(x.at, lang)}</span>
                <span className="h-who">
                  {x.table ? t.tableN(x.table) : t.orderTypeShort[x.type]}
                  {x.customer ? ` · ${x.customer}` : ""}
                  {x.source === "user" && <em className="tag">{t.fromDemo}</em>}
                </span>
                <span className="h-items">{t.items(x.totals.items)}</span>
                <span className={`h-method m-${x.method}`}>{t.methods[x.method]}</span>
                <span className="h-total">{x.voided ? <s>{rp(x.totals.total, lang)}</s> : rp(x.totals.total, lang)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <TxDetail tx={pos.txs.find((x) => x.id === open.id) ?? open} onClose={() => setOpen(null)} />}
    </>
  );
}

function TxDetail({ tx, onClose }: { tx: Tx; onClose: () => void }) {
  const { t, lang, pos } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState<VoidReason>("salahInput");
  return (
    <Modal onClose={onClose} title={`#${tx.no} · ${clock(tx.at, lang)}`} className="tx-modal">
      <div ref={ref}>
        <Receipt tx={tx} />
      </div>
      {tx.voided ? (
        <p className="hint warn">
          {t.voided}: {t.voidReasons[tx.voided.reason]} · {clock(tx.voided.at, lang)}
        </p>
      ) : voiding ? (
        <div className="void-box">
          <label className="field">
            <span>{t.voidReason}</span>
            <select value={reason} onChange={(e) => setReason(e.target.value as VoidReason)}>
              {(Object.keys(t.voidReasons) as VoidReason[]).map((r) => (
                <option key={r} value={r}>
                  {t.voidReasons[r]}
                </option>
              ))}
            </select>
          </label>
          <p className="hint">{t.voidNote}</p>
          <div className="row-actions">
            <button className="btn btn-ghost" onClick={() => setVoiding(false)}>
              {t.cancel}
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                pos.dispatch({ type: "void", id: tx.id, reason, now: Date.now() });
                setVoiding(false);
              }}
            >
              {t.voidConfirm}
            </button>
          </div>
        </div>
      ) : null}
      <div className="done-actions">
        <button className="btn" onClick={() => printElement(ref.current, "receipt")}>
          <Icon.printer size={18} /> {t.reprint}
        </button>
        <a className="btn" href={waLink(receiptText(tx, t, lang, pos.state.settings))} target="_blank" rel="noreferrer">
          <Icon.chat size={18} /> WhatsApp
        </a>
        {!tx.voided && !voiding && (
          <button className="btn btn-ghost danger" onClick={() => setVoiding(true)}>
            {t.voidTx}
          </button>
        )}
      </div>
    </Modal>
  );
}
