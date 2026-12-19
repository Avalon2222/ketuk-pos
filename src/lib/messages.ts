import { MENU_BY_ID, findChoice } from "../data/menu";
import { unitPrice, type Settings } from "./cart";
import type { Text } from "./i18n";
import type { Lang } from "./i18n-types";
import { insights } from "./insights";
import { pct, rp } from "./money";
import type { DailyReport } from "./report";
import { clock, formatDay } from "./time";
import { invoiceId, type Tx } from "./types";

export function optionSummary(itemId: string, options: string[], lang: Lang): string {
  const item = MENU_BY_ID[itemId];
  if (!item) return "";
  return options
    .map((o) => findChoice(item, o))
    .filter((c) => c && (c.delta > 0 || !["normal", "panas", "p0"].includes(c.id)))
    .map((c) => c!.label[lang])
    .join(", ");
}

/** Teks struk untuk dikirim lewat WhatsApp. */
export function receiptText(tx: Tx, t: Text, lang: Lang, settings: Settings): string {
  const rows: string[] = [];
  rows.push(`*${t.cafe}* · ${t.city}`);
  rows.push(`${invoiceId(dayFromId(tx.id), tx.no)} · ${clock(tx.at, lang)}`);
  rows.push(`${t.queueNo(tx.no)} · ${t.orderTypeShort[tx.type]}${tx.table ? ` · ${t.tableN(tx.table)}` : ""}`);
  rows.push("");
  for (const l of tx.lines) {
    const item = MENU_BY_ID[l.itemId];
    const price = unitPrice(item, l.options, tx.type, settings) * l.qty;
    const opt = optionSummary(l.itemId, l.options, lang);
    rows.push(`${l.qty}x ${item.name[lang]}${opt ? ` (${opt})` : ""}  ${rp(price, lang)}`);
  }
  rows.push("");
  rows.push(`${t.subtotal}: ${rp(tx.totals.subtotal, lang)}`);
  for (const d of tx.totals.discounts) rows.push(`${t.promoNames[d.id]}: -${rp(d.amount, lang)}`);
  if (tx.totals.service) rows.push(`${t.serviceCharge}: ${rp(tx.totals.service, lang)}`);
  if (tx.totals.tax) rows.push(`${t.pb1}: ${rp(tx.totals.tax, lang)}`);
  if (tx.totals.rounding) rows.push(`${t.rounding}: ${rp(tx.totals.rounding, lang)}`);
  rows.push(`*${t.total}: ${rp(tx.totals.total, lang)}*`);
  rows.push(`${t.methods[tx.method]}${tx.method === "cash" ? ` ${rp(tx.paid, lang)} · ${t.receiptChange} ${rp(tx.paid - tx.totals.total, lang)}` : ""}`);
  rows.push("");
  rows.push(t.receiptThanks);
  rows.push(`_${t.receiptDemo}_`);
  return rows.join("\n");
}

export function dayFromId(id: string): string {
  return id.slice(0, 10);
}

/** Pesan laporan harian yang dikirim ke WhatsApp pemilik. */
export function reportText(r: DailyReport, lastWeek: DailyReport | undefined, t: Text, lang: Lang, upTo?: number): string {
  const id = lang === "id";
  const rows: string[] = [];
  rows.push(`*${t.reportTitle} ${t.cafe}*`);
  rows.push(`${formatDay(r.dayKey, lang)}${upTo ? ` (${t.soFar(clock(upTo, lang))})` : ""}`);
  rows.push("");
  rows.push(`💰 ${t.kpi.net}: *${rp(r.net, lang)}*`);
  rows.push(`🧾 ${t.kpi.tx}: ${r.txCount} · ${t.kpi.avg} ${rp(r.avgTicket, lang)}`);
  rows.push(`📈 ${t.kpi.profit}: ${rp(r.grossProfit, lang)} (${t.marginOf(pct(r.margin, lang))})`);
  rows.push(`💵 ${t.collected}: ${rp(r.collected, lang)}`);
  rows.push("");
  rows.push(`*${t.paymentMix}*`);
  for (const m of ["cash", "qris", "card", "ojol"] as const) {
    const v = r.byMethod[m];
    if (v.count) rows.push(`• ${t.methods[m]}: ${rp(v.total, lang)} (${v.count})`);
  }
  rows.push("");
  rows.push(`*${t.topItems}*`);
  r.top.slice(0, 5).forEach((s, i) => rows.push(`${i + 1}. ${MENU_BY_ID[s.itemId].name[lang]} · ${s.qty}`));
  rows.push("");
  rows.push(`*${t.cashDrawer}*`);
  rows.push(`${t.expected}: ${rp(r.cash.expected, lang)}`);
  if (r.cash.counted !== undefined) {
    rows.push(`${t.counted}: ${rp(r.cash.counted, lang)}`);
    rows.push(`${t.variance}: ${r.cash.variance === 0 ? t.balanced : rp(r.cash.variance ?? 0, lang)}`);
  } else {
    rows.push(id ? "Belum dihitung kasir" : "Not counted yet");
  }
  const notes = insights(r, lastWeek, lang).slice(0, 4);
  if (notes.length) {
    rows.push("");
    rows.push(`*${t.insights}*`);
    for (const n of notes) rows.push(`• ${n.text}`);
  }
  rows.push("");
  rows.push(`_${t.waBot}_`);
  return rows.join("\n");
}

export function waLink(text: string): string {
  // Tanpa nomor tujuan: WhatsApp membuka daftar kontak, jadi demo tidak pernah mengirim ke nomor sungguhan.
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
