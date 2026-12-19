import { INGREDIENT_BY_ID } from "../data/ingredients";
import { MENU_BY_ID } from "../data/menu";
import type { Lang } from "./i18n-types";
import { pct, rp } from "./money";
import { busiestHour, change, type DailyReport } from "./report";
import { clock, dowOf } from "./time";

const DAYS = {
  id: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

function hh(h: number, lang: Lang) {
  return clock(Date.UTC(2026, 0, 1, h - 7), lang);
}

export type Insight = { tone: "good" | "warn" | "info"; text: string };

/**
 * Catatan otomatis: kalimat pendek yang menjelaskan angka laporan,
 * seperti yang biasanya ditulis manajer kafe di grup WhatsApp.
 */
export function insights(r: DailyReport, lastWeek: DailyReport | undefined, lang: Lang): Insight[] {
  const out: Insight[] = [];
  if (r.txCount === 0) return out;
  const id = lang === "id";

  if (lastWeek && lastWeek.net > 0) {
    const c = change(r.net, lastWeek.net) ?? 0;
    const day = DAYS[lang][dowOf(lastWeek.dayKey)];
    const p = pct(Math.abs(c), lang);
    out.push({
      tone: c >= 0 ? "good" : "warn",
      text: id
        ? `Penjualan bersih ${c >= 0 ? "naik" : "turun"} ${p} dibanding ${day} lalu.`
        : `Net sales are ${c >= 0 ? "up" : "down"} ${p} on last ${day}.`,
    });
  }

  const best = busiestHour(r);
  if (best) {
    out.push({
      tone: "info",
      text: id
        ? `Jam tersibuk ${hh(best.hour, lang)} sampai ${hh(best.hour + 1, lang)}: ${best.count} transaksi (${pct(best.share, lang)} hari ini).`
        : `Busiest hour was ${hh(best.hour, lang)} to ${hh(best.hour + 1, lang)}: ${best.count} transactions (${pct(best.share, lang)} of the day).`,
    });
  }

  const top = r.top[0];
  if (top && r.net > 0) {
    const name = MENU_BY_ID[top.itemId].name[lang];
    out.push({
      tone: "good",
      text: id
        ? `${name} paling laris: ${top.qty} porsi, ${pct(top.revenue / r.net, lang)} dari penjualan bersih.`
        : `${name} led the day: ${top.qty} sold, ${pct(top.revenue / r.net, lang)} of net sales.`,
    });
  }

  for (const s of r.soldOut.slice(0, 2)) {
    const item = MENU_BY_ID[s.itemId];
    const ing = Object.keys(item.recipe)[0] as keyof typeof INGREDIENT_BY_ID;
    const base = INGREDIENT_BY_ID[ing];
    const extra = Math.max(1, Math.ceil(base.morningStock * 0.3));
    out.push({
      tone: "warn",
      text: id
        ? `${item.name.id} habis pukul ${clock(s.at, lang)}. Pertimbangkan menambah ${extra} ${base.unit} ${base.name.id.toLowerCase()} untuk besok.`
        : `${item.name.en} sold out at ${clock(s.at, lang)}. Consider ordering ${extra} more ${base.unit} of ${base.name.en.toLowerCase()} for tomorrow.`,
    });
  }

  const hhPromo = r.promos.happyhour;
  if (hhPromo && hhPromo.count > 0) {
    out.push({
      tone: "info",
      text: id
        ? `Happy hour dipakai ${hhPromo.count} kali dengan total diskon ${rp(hhPromo.amount, lang)}.`
        : `Happy hour was used ${hhPromo.count} times for ${rp(hhPromo.amount, lang)} in discounts.`,
    });
  }

  const nonCash = r.txCount - r.byMethod.cash.count;
  if (r.txCount >= 10) {
    out.push({
      tone: "info",
      text: id
        ? `${pct(nonCash / r.txCount, lang)} transaksi tanpa uang tunai (QRIS, kartu, ojol).`
        : `${pct(nonCash / r.txCount, lang)} of transactions were cashless (QRIS, card, delivery apps).`,
    });
  }

  if (r.cash.variance !== undefined && r.cash.variance !== 0) {
    out.push({
      tone: "warn",
      text: id
        ? `Uang di laci selisih ${rp(r.cash.variance, lang)} dari seharusnya. Cek ulang kembalian dan transaksi tunai.`
        : `The cash drawer is off by ${rp(r.cash.variance, lang)}. Double-check change given and cash sales.`,
    });
  }

  if (r.voids.count > 0) {
    out.push({
      tone: "warn",
      text: id
        ? `${r.voids.count} transaksi dibatalkan senilai ${rp(r.voids.total, lang)}.`
        : `${r.voids.count} ${r.voids.count === 1 ? "transaction was" : "transactions were"} voided, worth ${rp(r.voids.total, lang)}.`,
    });
  }

  return out.slice(0, 6);
}
