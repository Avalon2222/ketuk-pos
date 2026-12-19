import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, MENU_BY_ID } from "../data/menu";
import { insights } from "../lib/insights";
import { reportText, waLink } from "../lib/messages";
import { num, pct, rp, rpShort } from "../lib/money";
import { buildReport, change, METHODS, TYPES, type DailyReport } from "../lib/report";
import { pastReport, reportSentAt, seededDay } from "../lib/store";
import { addDays, clock, formatDay, REPORT_HOUR, REPORT_MINUTE, wibTime } from "../lib/time";
import { CloseDay } from "./CloseDay";
import { useApp } from "./ctx";
import { Icon } from "./icons";
import { Modal, printElement } from "./ui";

export function Reports() {
  const { t, lang, now, pos, today } = useApp();
  const [day, setDay] = useState(today);
  const [wa, setWa] = useState(false);
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isToday = day === today;

  useEffect(() => setDay(today), [today]);

  const report: DailyReport = isToday ? pos.report : pastReport(day);
  const upTo = isToday && !pos.state.day.closing ? Math.min(now, wibTime(day, 22)) : undefined;

  // Pembanding: hari yang sama minggu lalu, dipotong pada jam yang sama bila hari ini masih berjalan.
  const lastWeek = useMemo(() => {
    const key = addDays(day, -7);
    if (!isToday) return pastReport(key);
    const cut = (upTo ?? now) - 7 * 86400_000;
    return buildReport(key, seededDay(key).filter((x) => x.at <= cut));
  }, [day, isToday, upTo, now]);

  const notes = useMemo(() => insights(report, lastWeek, lang), [report, lastWeek, lang]);
  const sentAt = reportSentAt(day, today, isToday ? pos.state.day.closing : undefined, now);
  const auto = clock(wibTime(day, REPORT_HOUR, REPORT_MINUTE), lang);
  const status = isToday
    ? pos.state.day.closing
      ? { tone: "sent", text: t.sentClose(clock(pos.state.day.closing.closedAt, lang)) }
      : sentAt
        ? { tone: "sent", text: t.sentAuto(auto) }
        : { tone: "live", text: `${t.live} · ${t.willSend(auto)}` }
    : { tone: "sent", text: t.sentClose(clock(sentAt ?? 0, lang)) };

  const text = reportText(report, lastWeek, t, lang, upTo);
  const delta = change(report.net, lastWeek.net);

  return (
    <div className="page reports" ref={ref}>
      <div className="page-head report-head">
        <div>
          <h1>{t.reportTitle}</h1>
          <p className="report-date">
            {formatDay(day, lang)}
            {upTo ? ` · ${t.soFar(clock(upTo, lang))}` : ""}
          </p>
          <p className={`status status-${status.tone}`}>
            {status.tone === "live" ? <span className="pulse" aria-hidden="true" /> : <Icon.check size={14} />}
            {status.text}
          </p>
        </div>
        <div className="report-actions no-print">
          {isToday && !pos.state.day.closing && (
            <button className="btn btn-primary" onClick={() => setClosing(true)}>
              <Icon.lock size={16} /> {t.closeDay}
            </button>
          )}
          <button className="btn" onClick={() => setWa(true)}>
            <Icon.chat size={16} /> {t.viewWa}
          </button>
          <button className="btn btn-ghost" onClick={() => printElement(ref.current, "report")}>
            <Icon.printer size={16} /> {t.printReport}
          </button>
        </div>
      </div>

      <TrendPicker day={day} setDay={setDay} today={today} todayNet={pos.report.net} />

      {report.txCount === 0 ? (
        <p className="empty">{t.noData}</p>
      ) : (
        <>
          <div className="kpis">
            <Kpi label={t.kpi.net} value={rp(report.net, lang)} sub={delta === undefined ? t.vsLastWeekSame : t.vsLastWeek(`${delta >= 0 ? "+" : "−"}${pct(Math.abs(delta), lang)}`)} tone={delta === undefined ? undefined : delta >= 0 ? "up" : "down"} />
            <Kpi label={t.kpi.tx} value={num(report.txCount, lang)} sub={t.items(report.items)} />
            <Kpi label={t.kpi.avg} value={rp(report.avgTicket, lang)} sub={`${t.collected}: ${rpShort(report.collected, lang)}`} />
            <Kpi label={t.kpi.profit} value={rp(report.grossProfit, lang)} sub={t.marginOf(pct(report.margin, lang))} />
          </div>

          {notes.length > 0 && (
            <section className="card insights">
              <h2>
                <Icon.spark size={18} /> {t.insights}
              </h2>
              <ul>
                {notes.map((n, i) => (
                  <li key={i} className={`ins ins-${n.tone}`}>
                    {n.text}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="report-grid">
            <HourlyChart report={report} />

            <section className="card">
              <h2>{t.paymentMix}</h2>
              <Bars
                rows={METHODS.filter((m) => report.byMethod[m].count > 0).map((m) => ({
                  key: m,
                  label: t.methods[m],
                  value: report.byMethod[m].total,
                  note: `${report.byMethod[m].count}×`,
                }))}
              />
              <h2 className="sub-h">{t.typeMix}</h2>
              <Bars
                rows={TYPES.map((x) => ({
                  key: x,
                  label: t.orderTypes[x],
                  value: report.byType[x].total,
                  note: `${report.byType[x].count}×`,
                }))}
              />
            </section>

            <section className="card top-items">
              <h2>{t.topItems}</h2>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t.item}</th>
                    <th scope="col" className="num">
                      {t.sold}
                    </th>
                    <th scope="col" className="num">
                      {t.revenue}
                    </th>
                    <th scope="col" className="num hide-sm">
                      {t.profit}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.top.slice(0, 8).map((s, i) => (
                    <tr key={s.itemId}>
                      <td>
                        <span className="rank">{i + 1}</span>
                        <span className="dot" style={{ background: MENU_BY_ID[s.itemId].tint }} />
                        {MENU_BY_ID[s.itemId].name[lang]}
                        <span className="inline-bar" style={{ width: `${(s.revenue / report.top[0].revenue) * 100}%` }} aria-hidden="true" />
                      </td>
                      <td className="num">{s.qty}</td>
                      <td className="num">{rpShort(s.revenue, lang)}</td>
                      <td className="num hide-sm">{pct(s.revenue > 0 ? s.profit / s.revenue : 0, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="card">
              <h2>{t.categoryMix}</h2>
              <Bars
                rows={CATEGORIES.map((c) => ({
                  key: c.id,
                  label: c.name[lang],
                  value: report.byCategory[c.id].revenue,
                  note: `${report.byCategory[c.id].qty}×`,
                }))}
              />
              <h2 className="sub-h">{t.soldOutTitle}</h2>
              {report.soldOut.length === 0 ? (
                <p className="muted small">{t.noSoldOut}</p>
              ) : (
                <ul className="soldout">
                  {report.soldOut.map((s) => (
                    <li key={s.itemId}>
                      <span>{MENU_BY_ID[s.itemId].name[lang]}</span>
                      <span className="muted">{t.soldOutAt(clock(s.at, lang))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card money">
              <h2>{t.moneyFlow}</h2>
              <dl className="ledger">
                <Row k={t.grossSales} v={rp(report.gross, lang)} />
                <Row k={t.discounts} v={`-${rp(report.discount, lang)}`} />
                <Row k={t.netSales} v={rp(report.net, lang)} strong />
                {report.service > 0 && <Row k={t.serviceCharge} v={rp(report.service, lang)} />}
                <Row k={t.pb1} v={rp(report.tax, lang)} />
                <Row k={t.rounding} v={rp(report.rounding, lang)} />
                <Row k={t.collected} v={rp(report.collected, lang)} strong />
                <Row k={t.cogs} v={`-${rp(report.cost, lang)}`} />
                <Row k={t.grossProfit} v={rp(report.grossProfit, lang)} strong />
                <Row k={t.voids} v={report.voids.count ? t.voidsN(report.voids.count, rp(report.voids.total, lang)) : "0"} />
              </dl>
              {Object.keys(report.promos).length > 0 && (
                <>
                  <h2 className="sub-h">{t.promosUsed}</h2>
                  <dl className="ledger">
                    {(Object.keys(report.promos) as (keyof typeof report.promos)[]).map((p) => (
                      <Row key={p} k={`${t.promoNames[p]} · ${t.usedN(report.promos[p]!.count)}`} v={`-${rp(report.promos[p]!.amount, lang)}`} />
                    ))}
                  </dl>
                </>
              )}
            </section>

            <section className="card cash-card">
              <h2>{t.cashDrawer}</h2>
              <dl className="ledger">
                <Row k={t.float} v={rp(report.cash.float, lang)} />
                <Row k={t.cashSales} v={rp(report.cash.sales, lang)} />
                <Row k={t.expected} v={rp(report.cash.expected, lang)} strong />
                {report.cash.counted !== undefined ? (
                  <>
                    <Row k={t.counted} v={rp(report.cash.counted, lang)} />
                    <div className={`variance ${report.cash.variance === 0 ? "ok" : "off"}`}>
                      <dt>{t.variance}</dt>
                      <dd>
                        {report.cash.variance === 0 ? (
                          <>
                            <Icon.check size={14} /> {t.balanced}
                          </>
                        ) : (
                          rp(report.cash.variance ?? 0, lang)
                        )}
                      </dd>
                    </div>
                  </>
                ) : (
                  <p className="muted small">{t.notCounted}</p>
                )}
              </dl>
              <h2 className="sub-h">{t.byCashier}</h2>
              <dl className="ledger">
                {(Object.keys(report.byCashier) as (keyof typeof report.byCashier)[]).map((c) => (
                  <Row key={c} k={`${t.cashiers[c]} · ${t.txCount(report.byCashier[c]!.count)}`} v={rp(report.byCashier[c]!.total, lang)} />
                ))}
              </dl>
            </section>
          </div>
        </>
      )}

      {wa && <WaPreview text={text} onClose={() => setWa(false)} sentAt={sentAt} />}
      {closing && <CloseDay onClose={() => setClosing(false)} lastWeek={lastWeek} />}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={strong ? "strong" : ""}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "up" | "down" }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      <span className={`kpi-sub${tone ? ` ${tone}` : ""}`}>{sub}</span>
    </div>
  );
}

function Bars({ rows }: { rows: { key: string; label: string; value: number; note?: string }[] }) {
  const { lang } = useApp();
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="hbar-top">
            <span>{r.label}</span>
            <span className="muted">
              {r.note} · {pct(r.value / total, lang)}
            </span>
            <strong>{rpShort(r.value, lang)}</strong>
          </div>
          <div className="hbar-track">
            <span style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function HourlyChart({ report }: { report: DailyReport }) {
  const { t, lang } = useApp();
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const data = report.byHour;
  const max = Math.max(1, ...data.map((d) => d.net));
  const [wrap, setWrap] = useState<HTMLDivElement | null>(null);
  const [W, setW] = useState(600);
  useEffect(() => {
    if (!wrap) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [wrap]);
  const H = W < 500 ? 170 : 210;
  const pad = { l: 8, r: 8, t: 12, b: 22 };
  const bw = (W - pad.l - pad.r) / data.length;
  const hh = (h: number) => clock(Date.UTC(2026, 0, 1, h - 7), lang);
  const ticks = [0.5, 1].map((f) => max * f);

  return (
    <section className="card hourly">
      <div className="card-head">
        <div>
          <h2>{t.hourly}</h2>
          <p className="muted small">{t.hourlySub}</p>
        </div>
        <button className="btn btn-sm btn-ghost no-print" onClick={() => setTable((v) => !v)} aria-pressed={table}>
          {table ? t.showChart : t.showTable}
        </button>
      </div>
      {table ? (
        <table className="mini-table">
          <thead>
            <tr>
              <th scope="col">{t.hour}</th>
              <th scope="col" className="num">
                {t.txShort}
              </th>
              <th scope="col" className="num">
                {t.netSales}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.hour}>
                <td>{hh(d.hour)}</td>
                <td className="num">{d.count}</td>
                <td className="num">{rp(d.net, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="chart-wrap" ref={setWrap} onMouseLeave={() => setHover(null)}>
          <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={t.hourly}>
            {ticks.map((v) => {
              const y = pad.t + (1 - v / max) * (H - pad.t - pad.b);
              return (
                <g key={v}>
                  <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} className="grid" />
                  <text x={W - pad.r} y={y - 4} className="axis-label" textAnchor="end">
                    {rpShort(v, lang)}
                  </text>
                </g>
              );
            })}
            <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="baseline" />
            {data.map((d, i) => {
              const h = (d.net / max) * (H - pad.t - pad.b);
              const x = pad.l + i * bw + 2;
              const y = H - pad.b - h;
              const w = bw - 4;
              const r = Math.min(4, w / 2, h);
              return (
                <g key={d.hour}>
                  <path
                    d={h > 0 ? `M${x} ${H - pad.b}V${y + r}q0 -${r} ${r} -${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${H - pad.b}z` : ""}
                    className={`bar${hover === i ? " on" : ""}`}
                  />
                  <rect
                    x={pad.l + i * bw}
                    y={pad.t}
                    width={bw}
                    height={H - pad.t}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onClick={() => setHover(hover === i ? null : i)}
                  />
                  {(W > 640 || i % 2 === 0) && (
                    <text x={x + w / 2} y={H - 6} className="axis-label" textAnchor="middle">
                      {hh(d.hour).slice(0, 2)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div className="tooltip" style={{ left: `${((hover + 0.5) / data.length) * 100}%` }}>
              <strong>
                {hh(data[hover].hour)}–{hh(data[hover].hour + 1)}
              </strong>
              <span>{rp(data[hover].net, lang)}</span>
              <span className="muted">{t.txCount(data[hover].count)}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Grafik 30 hari yang sekaligus menjadi pemilih tanggal laporan. */
function TrendPicker({ day, setDay, today, todayNet }: { day: string; setDay: (d: string) => void; today: string; todayNet: number }) {
  const { t, lang } = useApp();
  const days = useMemo(() => Array.from({ length: 30 }, (_, i) => addDays(today, i - 29)), [today]);
  const values = days.map((d) => (d === today ? todayNet : pastReport(d).net));
  const max = Math.max(1, ...values);
  const [hover, setHover] = useState<number | null>(null);
  const idx = days.indexOf(day);
  return (
    <section className="card trend no-print">
      <div className="card-head">
        <div>
          <h2>{t.trend}</h2>
          <p className="muted small">{t.trendSub}</p>
        </div>
        <div className="day-nav">
          <button className="icon-btn" disabled={idx <= 0} onClick={() => setDay(days[idx - 1])} aria-label="←">
            <Icon.back size={18} />
          </button>
          <select value={day} onChange={(e) => setDay(e.target.value)} aria-label={t.reportTitle}>
            {[...days].reverse().map((d) => (
              <option key={d} value={d}>
                {d === today ? t.today : formatDay(d, lang, "short")} · {formatDay(d, lang, "weekday")}
              </option>
            ))}
          </select>
          <button className="icon-btn flip" disabled={idx >= days.length - 1} onClick={() => setDay(days[idx + 1])} aria-label="→">
            <Icon.back size={18} />
          </button>
        </div>
      </div>
      <div className="trend-bars" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <button
            key={d}
            className={`tb${d === day ? " on" : ""}${d === today ? " today" : ""}`}
            onClick={() => setDay(d)}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            aria-label={`${formatDay(d, lang, "short")}: ${rp(values[i], lang)}`}
            aria-pressed={d === day}
          >
            <span style={{ height: `${Math.max(3, (values[i] / max) * 100)}%` }} />
          </button>
        ))}
        {hover !== null && (
          <div className="tooltip" style={{ left: `${((hover + 0.5) / days.length) * 100}%` }}>
            <strong>
              {days[hover] === today ? t.today : formatDay(days[hover], lang, "short")} · {formatDay(days[hover], lang, "weekday")}
            </strong>
            <span>{rp(values[hover], lang)}</span>
          </div>
        )}
      </div>
    </section>
  );
}

/** Pratinjau pesan WhatsApp yang diterima pemilik. */
export function WaPreview({ text, onClose, sentAt }: { text: string; onClose: () => void; sentAt?: number }) {
  const { t, lang, now } = useApp();
  const [copied, setCopied] = useState(false);
  return (
    <Modal onClose={onClose} title={t.viewWa} className="wa-modal">
      <WaPhone text={text} time={clock(sentAt ?? now, lang)} />
      <div className="done-actions">
        <button
          className="btn"
          onClick={() => {
            navigator.clipboard?.writeText(text).then(() => setCopied(true));
          }}
        >
          <Icon.copy size={16} /> {copied ? t.copied : t.copyText}
        </button>
        <a className="btn btn-primary" href={waLink(text)} target="_blank" rel="noreferrer">
          <Icon.send size={16} /> {t.openWa}
        </a>
      </div>
    </Modal>
  );
}

export function WaPhone({ text, time }: { text: string; time: string }) {
  const { t } = useApp();
  return (
    <div className="phone">
      <div className="phone-head">
        <span className="avatar">KT</span>
        <div>
          <strong>{t.waTo}</strong>
          <small>{t.waBot}</small>
        </div>
      </div>
      <div className="phone-body">
        <div className="bubble">
          {text.split("\n").map((line, i) => (
            <p key={i}>{formatWa(line)}</p>
          ))}
          <span className="bubble-time">
            {time} <Icon.check size={12} />
          </span>
        </div>
      </div>
    </div>
  );
}

/** Format sederhana gaya WhatsApp: *tebal* dan _miring_. */
function formatWa(line: string): React.ReactNode {
  if (!line) return "\u00a0";
  const parts = line.split(/(\*[^*]+\*|_[^_]+_)/g);
  return parts.map((p, i) =>
    p.startsWith("*") && p.endsWith("*") && p.length > 2 ? (
      <b key={i}>{p.slice(1, -1)}</b>
    ) : p.startsWith("_") && p.endsWith("_") && p.length > 2 ? (
      <i key={i}>{p.slice(1, -1)}</i>
    ) : (
      p
    ),
  );
}
