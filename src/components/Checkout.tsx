import { useEffect, useMemo, useRef, useState } from "react";
import { encode } from "uqr";
import type { PayMethod } from "../lib/cart";
import { receiptText, waLink } from "../lib/messages";
import { cashSuggestions, rp } from "../lib/money";
import { makeTx, nextQueueNo } from "../lib/store";
import { invoiceId, type Tx } from "../lib/types";
import { useApp } from "./ctx";
import { Icon } from "./icons";
import { Receipt } from "./Receipt";
import { Modal, printElement, vibrate } from "./ui";

export function Checkout({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { t, lang, pos } = useApp();
  const { state, dispatch, totals } = pos;
  const isOjol = state.cart.type === "ojol";
  const [method, setMethod] = useState<PayMethod>(isOjol ? "ojol" : "cash");
  const [cash, setCash] = useState("");
  const [done, setDone] = useState<Tx | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const total = totals.total;
  const received = Number(cash || 0);
  const quick = useMemo(() => cashSuggestions(total), [total]);
  const canPay = method !== "cash" || received >= total;

  const finish = (m: PayMethod = method) => {
    if (m === "cash" && received < total) return;
    const tx = makeTx(state, { method: m, paid: m === "cash" ? received : total, now: Date.now() });
    dispatch({ type: "pay", tx });
    setDone(tx);
    vibrate(30);
  };

  if (done) {
    const changeDue = done.method === "cash" ? done.paid - done.totals.total : 0;
    return (
      <Modal onClose={onDone} className="done-modal" title={t.paid}>
        <div className="done">
          <div className="done-check" aria-hidden="true">
            <Icon.check size={38} />
          </div>
          <p className="done-queue">{t.queueNo(done.no)}</p>
          {done.method === "cash" && <p className="done-change">{t.changeDue(rp(changeDue, lang))}</p>}
          <p className="muted">{t.sentToKitchen}</p>
        </div>
        <div ref={receiptRef}>
          <Receipt tx={done} />
        </div>
        <div className="done-actions">
          <button className="btn" onClick={() => printElement(receiptRef.current, "receipt")}>
            <Icon.printer size={18} /> {t.printReceipt}
          </button>
          <a className="btn" href={waLink(receiptText(done, t, lang, state.settings))} target="_blank" rel="noreferrer">
            <Icon.chat size={18} /> {t.sendReceipt}
          </a>
          <button className="btn btn-primary" onClick={onDone} data-autofocus>
            {t.nextOrder}
          </button>
        </div>
      </Modal>
    );
  }

  const methods: { id: PayMethod; icon: React.ReactNode }[] = isOjol
    ? [{ id: "ojol", icon: <Icon.bike size={18} /> }]
    : [
        { id: "cash", icon: <Icon.cash size={18} /> },
        { id: "qris", icon: <Icon.qr size={18} /> },
        { id: "card", icon: <Icon.card size={18} /> },
      ];

  return (
    <Modal onClose={onClose} wide className="checkout" title={t.payment}>
      <div className="checkout-grid">
        <div className="checkout-total">
          <span className="muted">{t.total}</span>
          <strong>{rp(total, lang)}</strong>
          <span className="muted">
            {t.items(totals.items)}
            {state.cart.table ? ` · ${t.tableN(state.cart.table)}` : ""}
            {state.cart.customer ? ` · ${state.cart.customer}` : ""}
          </span>
          <div className="methods" role="tablist" aria-label={t.payment}>
            {methods.map((m) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={method === m.id}
                className={method === m.id ? "on" : ""}
                onClick={() => setMethod(m.id)}
              >
                {m.icon}
                {t.methods[m.id]}
              </button>
            ))}
          </div>
        </div>

        <div className="checkout-pane" role="tabpanel">
          {method === "cash" && (
            <CashPane cash={cash} setCash={setCash} quick={quick} total={total} onPay={() => finish("cash")} canPay={canPay} />
          )}
          {method === "qris" && <QrisPane total={total} onPaid={() => finish("qris")} />}
          {method === "card" && (
            <div className="pane-center">
              <div className="edc" aria-hidden="true">
                <Icon.card size={40} />
              </div>
              <h3>{t.cardTitle}</h3>
              <p className="muted">{t.cardNote}</p>
              <button className="btn btn-pay" onClick={() => finish("card")} data-autofocus>
                <span>{t.confirm}</span>
                <strong>{rp(total, lang)}</strong>
              </button>
            </div>
          )}
          {method === "ojol" && (
            <div className="pane-center">
              <div className="edc" aria-hidden="true">
                <Icon.bike size={40} />
              </div>
              <h3>{t.ojolTitle}</h3>
              <p className="muted">{t.ojolNotePay}</p>
              <button className="btn btn-pay" onClick={() => finish("ojol")} data-autofocus>
                <span>{t.confirm}</span>
                <strong>{rp(total, lang)}</strong>
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function CashPane({
  cash,
  setCash,
  quick,
  total,
  onPay,
  canPay,
}: {
  cash: string;
  setCash: (v: string) => void;
  quick: number[];
  total: number;
  onPay: () => void;
  canPay: boolean;
}) {
  const { t, lang } = useApp();
  const received = Number(cash || 0);
  const press = (k: string) => {
    vibrate(5);
    if (k === "C") return setCash("");
    if (k === "⌫") return setCash(cash.slice(0, -1));
    const next = (cash + k).replace(/^0+/, "");
    if (next.length > 9) return;
    setCash(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("⌫");
      else if (e.key === "Enter" && canPay) {
        e.preventDefault();
        onPay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="cash">
      <div className="cash-display">
        <span className="muted">{t.cashReceived}</span>
        <output aria-live="polite">{rp(received, lang)}</output>
        <span className={`cash-change${received >= total ? " ok" : received > 0 ? " short" : ""}`}>
          {received >= total ? `${t.change} ${rp(received - total, lang)}` : received > 0 ? t.short(rp(total - received, lang)) : "\u00a0"}
        </span>
      </div>
      <div className="quick">
        {quick.map((v, i) => (
          <button key={v} className={`chip${received === v ? " on" : ""}`} onClick={() => setCash(String(v))}>
            {i === 0 ? t.exact : rp(v, lang)}
          </button>
        ))}
      </div>
      <div className="keypad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫"].map((k) => (
          <button key={k} onClick={() => press(k)} aria-label={k === "⌫" ? t.keypadClear : k}>
            {k}
          </button>
        ))}
      </div>
      <button className="btn btn-pay" disabled={!canPay} onClick={onPay}>
        <span>{t.finish}</span>
        <strong>{received >= total ? `${t.change} ${rp(received - total, lang)}` : rp(total, lang)}</strong>
      </button>
    </div>
  );
}

function QrisPane({ total, onPaid }: { total: number; onPaid: () => void }) {
  const { t, lang, pos } = useApp();
  const [left, setLeft] = useState(300);
  const [paying, setPaying] = useState(false);
  const inv = invoiceId(pos.state.day.dayKey, nextQueueNo(pos.state.day));
  const qr = useMemo(
    () => encode(`KETUK-DEMO|${inv}|IDR ${total}|Kedai Teduh (fiktif)|bukan pembayaran sungguhan`, { ecc: "M", border: 0 }),
    [inv, total],
  );
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const path = useMemo(() => {
    let d = "";
    qr.data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
    return d;
  }, [qr]);
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");

  const simulate = () => {
    setPaying(true);
    setTimeout(onPaid, 900);
  };

  return (
    <div className="qris">
      <div className={`qris-card${paying ? " paid" : ""}`}>
        <div className="qris-head">
          <strong>QRIS</strong>
          <span>Kedai Teduh</span>
        </div>
        <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} className="qr" role="img" aria-label={t.qrisTitle} shapeRendering="crispEdges">
          <rect x="-2" y="-2" width={qr.size + 4} height={qr.size + 4} fill="#fff" />
          <path d={path} fill="#111" />
        </svg>
        <div className="qris-amount">{rp(total, lang)}</div>
        <div className="qris-sub">{inv}</div>
        {paying && (
          <div className="qris-ok">
            <Icon.check size={44} />
            <span>{t.qrisPaid}</span>
          </div>
        )}
      </div>
      <p className="qris-status">
        <span className="pulse" aria-hidden="true" /> {t.qrisWaiting} · {t.qrisExpires(`${mm}:${ss}`)}
      </p>
      <p className="hint">{t.qrisNote}</p>
      <button className="btn btn-pay" onClick={simulate} disabled={paying || left === 0} data-autofocus>
        <span>{t.qrisSimulate}</span>
        <strong>{rp(total, lang)}</strong>
      </button>
    </div>
  );
}
