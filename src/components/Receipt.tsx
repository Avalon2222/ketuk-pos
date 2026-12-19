import { MENU_BY_ID } from "../data/menu";
import { unitPrice } from "../lib/cart";
import { optionSummary } from "../lib/messages";
import { pct, rp } from "../lib/money";
import { clock, formatDay } from "../lib/time";
import { invoiceId, type Tx } from "../lib/types";
import { useApp } from "./ctx";

/** Struk kasir bergaya kertas thermal 58 mm. */
export function Receipt({ tx }: { tx: Tx }) {
  const { t, lang, pos } = useApp();
  const settings = pos.state.settings;
  const day = tx.id.slice(0, 10);
  const r = (n: number) => rp(n, lang).replace(/^Rp\s?/, "");
  return (
    <div className={`receipt${tx.voided ? " void" : ""}`}>
      <div className="r-center">
        <strong className="r-title">{t.cafe.toUpperCase()}</strong>
        <span>Jl. Teduh Raya 17, {t.city}</span>
        <span>{t.receiptDemo}</span>
      </div>
      <hr />
      <div className="r-row">
        <span>{invoiceId(day, tx.no)}</span>
        <span>#{tx.no}</span>
      </div>
      <div className="r-row">
        <span>{formatDay(day, lang, "short")} {clock(tx.at, lang)}</span>
        <span>{t.cashiers[tx.cashier]}</span>
      </div>
      <div className="r-row">
        <span>
          {t.orderTypeShort[tx.type]}
          {tx.table ? ` · ${t.tableN(tx.table)}` : ""}
        </span>
        <span>{tx.customer ?? ""}</span>
      </div>
      <hr />
      {tx.lines.map((l) => {
        const item = MENU_BY_ID[l.itemId];
        const unit = unitPrice(item, l.options, tx.type, settings);
        const opt = optionSummary(l.itemId, l.options, lang);
        return (
          <div key={l.key} className="r-line">
            <div className="r-row">
              <span>{item.name[lang]}</span>
            </div>
            {(opt || l.note) && <div className="r-opt">{[opt, l.note].filter(Boolean).join(" · ")}</div>}
            <div className="r-row">
              <span>
                {l.qty} x {r(unit)}
              </span>
              <span>{r(unit * l.qty)}</span>
            </div>
          </div>
        );
      })}
      <hr />
      <div className="r-row">
        <span>{t.subtotal}</span>
        <span>{r(tx.totals.subtotal)}</span>
      </div>
      {tx.totals.discounts.map((d) => (
        <div key={d.id} className="r-row">
          <span>{t.promoNames[d.id]}</span>
          <span>-{r(d.amount)}</span>
        </div>
      ))}
      {tx.totals.service > 0 && (
        <div className="r-row">
          <span>{t.serviceCharge}</span>
          <span>{r(tx.totals.service)}</span>
        </div>
      )}
      {tx.totals.tax > 0 && (
        <div className="r-row">
          <span>PB1 {pct(tx.totals.tax / Math.max(1, tx.totals.net + tx.totals.service), lang)}</span>
          <span>{r(tx.totals.tax)}</span>
        </div>
      )}
      {tx.totals.rounding !== 0 && (
        <div className="r-row">
          <span>{t.rounding}</span>
          <span>{r(tx.totals.rounding)}</span>
        </div>
      )}
      <div className="r-row r-total">
        <span>{t.total.toUpperCase()}</span>
        <span>{rp(tx.totals.total, lang)}</span>
      </div>
      <div className="r-row">
        <span>{t.methods[tx.method]}</span>
        <span>{r(tx.paid)}</span>
      </div>
      {tx.method === "cash" && (
        <div className="r-row">
          <span>{t.receiptChange}</span>
          <span>{r(tx.paid - tx.totals.total)}</span>
        </div>
      )}
      <hr />
      {tx.voided && <div className="r-center r-void">*** {t.receiptVoid} ***</div>}
      <div className="r-center">
        <span>{t.receiptThanks}</span>
        <span>{t.receiptWifi}</span>
      </div>
    </div>
  );
}
