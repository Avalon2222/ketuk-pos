import { useState } from "react";
import { reportText } from "../lib/messages";
import { rp } from "../lib/money";
import type { DailyReport } from "../lib/report";
import { buildReport } from "../lib/report";
import { clock } from "../lib/time";
import { useApp } from "./ctx";
import { Icon } from "./icons";
import { WaPhone } from "./Reports";
import { Modal, Stepper } from "./ui";

const DENOMS = [100000, 50000, 20000, 10000, 5000, 2000, 1000];

export function CloseDay({ onClose, lastWeek }: { onClose: () => void; lastWeek: DailyReport }) {
  const { t, lang, pos } = useApp();
  const { report, dispatch, txs, state } = pos;
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [coins, setCoins] = useState("");
  const [sentAt, setSentAt] = useState<number | null>(null);

  const counted = DENOMS.reduce((s, d) => s + d * (counts[d] ?? 0), 0) + Number(coins || 0);
  const expected = report.cash.expected;
  const variance = counted - expected;

  // Isi otomatis contoh: pecahan yang mendekati jumlah seharusnya, agar demo cepat dicoba.
  const autofill = () => {
    let rest = expected;
    const next: Record<number, number> = {};
    for (const d of DENOMS) {
      next[d] = Math.floor(rest / d);
      rest -= next[d] * d;
    }
    setCounts(next);
    setCoins(String(rest));
  };

  const send = () => {
    const now = Date.now();
    dispatch({
      type: "close",
      closing: { closedAt: now, counted, breakdown: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v])), by: "demo" },
    });
    setSentAt(now);
    setStep(3);
  };

  const preview = buildReport(state.day.dayKey, txs, { closedAt: sentAt ?? Date.now(), counted, by: "demo" });

  return (
    <Modal onClose={onClose} title={t.closeTitle} className="close-modal" wide={step === 3}>
      <ol className="steps" aria-label={t.closeTitle}>
        <li className={step >= 1 ? "on" : ""}>{t.closeStep1}</li>
        <li className={step >= 2 ? "on" : ""}>{t.closeStep2}</li>
        <li className={step >= 3 ? "on" : ""}>{t.sentTitle}</li>
      </ol>

      {step === 1 && (
        <>
          <div className="denoms">
            {DENOMS.map((d) => (
              <div key={d} className="denom">
                <span className="bill" data-d={d}>
                  {rp(d, lang)}
                </span>
                <Stepper value={counts[d] ?? 0} min={0} onChange={(v) => setCounts((c) => ({ ...c, [d]: Math.max(0, v) }))} labels={{ dec: `-${d}`, inc: `+${d}` }} />
                <span className="num">{rp(d * (counts[d] ?? 0), lang)}</span>
              </div>
            ))}
            <label className="denom">
              <span className="bill coin">{t.coins}</span>
              <input inputMode="numeric" value={coins} onChange={(e) => setCoins(e.target.value.replace(/\D/g, "").slice(0, 7))} placeholder="0" />
              <span className="num">{rp(Number(coins || 0), lang)}</span>
            </label>
          </div>
          <button className="btn btn-sm btn-ghost" onClick={autofill}>
            <Icon.spark size={14} /> {lang === "id" ? "Isi contoh sesuai jumlah seharusnya" : "Fill a sample count"}
          </button>
          <dl className="ledger close-sum">
            <div>
              <dt>{t.expected}</dt>
              <dd>{rp(expected, lang)}</dd>
            </div>
            <div className="strong">
              <dt>{t.countedTotal}</dt>
              <dd>{rp(counted, lang)}</dd>
            </div>
            <div className={`variance ${variance === 0 ? "ok" : "off"}`}>
              <dt>{t.variance}</dt>
              <dd>{variance === 0 ? t.balanced : rp(variance, lang)}</dd>
            </div>
          </dl>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              {t.cancel}
            </button>
            <button className="btn btn-primary" onClick={() => setStep(2)}>
              {t.next}
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <dl className="ledger">
            <div className="strong">
              <dt>{t.kpi.net}</dt>
              <dd>{rp(report.net, lang)}</dd>
            </div>
            <div>
              <dt>{t.kpi.tx}</dt>
              <dd>{report.txCount}</dd>
            </div>
            <div>
              <dt>{t.collected}</dt>
              <dd>{rp(report.collected, lang)}</dd>
            </div>
            <div>
              <dt>{t.expected}</dt>
              <dd>{rp(expected, lang)}</dd>
            </div>
            <div>
              <dt>{t.counted}</dt>
              <dd>{rp(counted, lang)}</dd>
            </div>
            <div className={`variance ${variance === 0 ? "ok" : "off"}`}>
              <dt>{t.variance}</dt>
              <dd>{variance === 0 ? t.balanced : rp(variance, lang)}</dd>
            </div>
          </dl>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>
              {t.back}
            </button>
            <button className="btn btn-primary" onClick={send}>
              <Icon.send size={16} /> {t.closeSend}
            </button>
          </div>
        </>
      )}

      {step === 3 && sentAt && (
        <div className="sent">
          <div>
            <div className="done-check" aria-hidden="true">
              <Icon.check size={34} />
            </div>
            <h3>{t.sentTitle}</h3>
            <p className="muted">{t.sentBody}</p>
            <button className="btn btn-primary" onClick={onClose} data-autofocus>
              {t.close}
            </button>
          </div>
          <WaPhone text={reportText(preview, lastWeek, t, lang)} time={clock(sentAt, lang)} />
        </div>
      )}
    </Modal>
  );
}
