import { useMemo } from "react";
import { INGREDIENTS } from "../data/ingredients";
import { MENU, defaultOptions } from "../data/menu";
import { num } from "../lib/money";
import { morningStock, portionsLeft, usageOfTxs } from "../lib/stock";
import { clock, CLOSE_HOUR, OPEN_HOUR, wibTime } from "../lib/time";
import { useApp } from "./ctx";
import { Icon } from "./icons";

export function Stock() {
  const { t, lang, now, pos } = useApp();
  const { stock, txs, state, dispatch } = pos;
  const used = useMemo(() => usageOfTxs(txs), [txs]);
  const base = morningStock();
  const key = state.day.dayKey;
  const open = wibTime(key, OPEN_HOUR);
  const close = wibTime(key, CLOSE_HOUR);
  const elapsed = Math.max(1, Math.min(now, close) - open);

  const rows = INGREDIENTS.map((ing) => {
    const u = used[ing.id] ?? 0;
    const left = stock[ing.id];
    const rate = u / elapsed; // per ms
    const runOut = rate > 0 && now < close ? now + left / rate : undefined;
    const status = left <= 0 ? "out" : left <= ing.lowAt ? "low" : "ok";
    const restockStep = ing.unit === "g" || ing.unit === "ml" ? Math.round(ing.morningStock / 4 / 100) * 100 : Math.max(5, Math.round(ing.morningStock / 4));
    return { ing, u, left, runOut, status, restockStep, start: base[ing.id] + (state.day.restock[ing.id] ?? 0) };
  }).sort((a, b) => a.left / a.start - b.left / b.start);

  const menu = MENU.map((m) => ({ m, n: portionsLeft(m, stock, defaultOptions(m)) }));
  const out = menu.filter((x) => x.n <= 0);
  const low = menu.filter((x) => x.n > 0 && x.n <= 5);

  return (
    <div className="page stock">
      <div className="page-head">
        <div>
          <h1>{t.stockTitle}</h1>
          <p className="muted">{t.stockSub}</p>
        </div>
      </div>

      <section className="card avail">
        <h2>{t.menuStatus}</h2>
        {out.length + low.length === 0 ? (
          <p className="muted">{t.allAvailable}</p>
        ) : (
          <div className="avail-list">
            {out.map(({ m }) => (
              <span key={m.id} className="pill pill-out">
                {m.name[lang]} · {t.menuOut}
              </span>
            ))}
            {low.map(({ m, n }) => (
              <span key={m.id} className="pill pill-low">
                {m.name[lang]} · {t.portions(n)}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <table className="stock-table">
          <thead>
            <tr>
              <th scope="col">{t.ingredient}</th>
              <th scope="col" className="num hide-sm">
                {t.morning}
              </th>
              <th scope="col" className="num hide-sm">
                {t.used}
              </th>
              <th scope="col">{t.remaining}</th>
              <th scope="col" className="hide-sm">
                {t.runsOut}
              </th>
              <th scope="col" className="num">
                <span className="sr-only">{t.restock}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ ing, u, left, runOut, status, restockStep, start }) => {
              const unit = t.units[ing.unit];
              const ratio = Math.max(0, Math.min(1, left / start));
              return (
                <tr key={ing.id} className={`st-${status}`}>
                  <th scope="row">
                    {ing.name[lang]}
                    <span className={`status-pill s-${status}`}>{status === "out" ? t.statusOut : status === "low" ? t.statusLow : t.statusOk}</span>
                  </th>
                  <td className="num hide-sm">
                    {num(start, lang)} {unit}
                  </td>
                  <td className="num hide-sm">
                    {num(u, lang)} {unit}
                  </td>
                  <td>
                    <div className="meter" aria-hidden="true">
                      <span style={{ width: `${ratio * 100}%` }} />
                    </div>
                    <span className="meter-val">
                      {num(Math.max(0, left), lang)} {unit}
                    </span>
                  </td>
                  <td className="hide-sm small">
                    {runOut && runOut < close ? <span className="warn-text">{t.runsOutAt(clock(runOut, lang))}</span> : <span className="muted">{t.enough}</span>}
                  </td>
                  <td className="num">
                    <button className="btn btn-sm" onClick={() => dispatch({ type: "restock", id: ing.id, amount: restockStep })} aria-label={`${t.restock} ${ing.name[lang]} +${restockStep}`}>
                      <Icon.plus size={14} /> {num(restockStep, lang)}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
