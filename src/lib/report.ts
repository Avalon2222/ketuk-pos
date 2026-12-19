import { CATEGORIES, findChoice, MENU, MENU_BY_ID, unitCost, type CategoryId } from "../data/menu";
import type { OrderType, PayMethod, PromoId } from "./cart";
import { soldOutTimeline, type SoldOut } from "./stock";
import { CLOSE_HOUR, hourOf, OPEN_HOUR } from "./time";
import { OPENING_FLOAT, type CashierId, type DayClosing, type Tx } from "./types";

export const METHODS: PayMethod[] = ["cash", "qris", "card", "ojol"];
export const TYPES: OrderType[] = ["dinein", "takeaway", "ojol"];

export type ItemStat = { itemId: string; qty: number; revenue: number; profit: number };

export type DailyReport = {
  dayKey: string;
  txCount: number;
  items: number;
  /** Penjualan kotor sebelum diskon. */
  gross: number;
  discount: number;
  /** Penjualan bersih = kotor - diskon (dasar laba). */
  net: number;
  service: number;
  tax: number;
  rounding: number;
  /** Uang yang benar-benar diterima. */
  collected: number;
  cost: number;
  grossProfit: number;
  margin: number;
  avgTicket: number;
  byMethod: Record<PayMethod, { count: number; total: number }>;
  byType: Record<OrderType, { count: number; total: number }>;
  byCategory: Record<CategoryId, { qty: number; revenue: number }>;
  byCashier: Partial<Record<CashierId, { count: number; total: number }>>;
  /** Penjualan bersih per jam buka (index 0 = 07.00). */
  byHour: { hour: number; count: number; net: number }[];
  promos: Partial<Record<PromoId, { count: number; amount: number }>>;
  voids: { count: number; total: number };
  top: ItemStat[];
  /** Menu yang tidak terjual sama sekali. */
  unsold: string[];
  soldOut: SoldOut[];
  cash: { float: number; sales: number; expected: number; counted?: number; variance?: number };
  closing?: DayClosing;
};

/**
 * Pendapatan per baris = penjualan bersih pesanan dibagi proporsional menurut harga baris.
 * Dengan begitu jumlah pendapatan seluruh item sama dengan penjualan bersih harian.
 */
function itemShares(t: Tx): number[] {
  const gross = t.lines.map((l) => {
    const item = MENU_BY_ID[l.itemId];
    if (!item) return 0;
    const unit = l.options.reduce((p, o) => p + (findChoice(item, o)?.delta ?? 0), item.price);
    return unit * l.qty;
  });
  const total = gross.reduce((s, v) => s + v, 0);
  return gross.map((g) => (total > 0 ? (g / total) * t.totals.net : 0));
}

export function buildReport(dayKey: string, all: Tx[], closing?: DayClosing): DailyReport {
  const txs = all.filter((t) => !t.voided);
  const voided = all.filter((t) => t.voided);
  const sum = (f: (t: Tx) => number) => txs.reduce((s, t) => s + f(t), 0);

  const gross = sum((t) => t.totals.subtotal);
  const discount = sum((t) => t.totals.discount);
  const net = sum((t) => t.totals.net);
  const cost = sum((t) => t.totals.cost);
  const collected = sum((t) => t.totals.total);

  const byMethod = Object.fromEntries(METHODS.map((m) => [m, { count: 0, total: 0 }])) as DailyReport["byMethod"];
  const byType = Object.fromEntries(TYPES.map((m) => [m, { count: 0, total: 0 }])) as DailyReport["byType"];
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, { qty: 0, revenue: 0 }])) as DailyReport["byCategory"];
  const byCashier: DailyReport["byCashier"] = {};
  const byHour = Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => ({ hour: OPEN_HOUR + i, count: 0, net: 0 }));
  const promos: DailyReport["promos"] = {};
  const itemMap = new Map<string, ItemStat>();

  for (const t of txs) {
    byMethod[t.method].count++;
    byMethod[t.method].total += t.totals.total;
    byType[t.type].count++;
    byType[t.type].total += t.totals.total;
    const c = (byCashier[t.cashier] ??= { count: 0, total: 0 });
    c.count++;
    c.total += t.totals.total;
    const h = hourOf(t.at);
    const slot = byHour[Math.min(byHour.length - 1, Math.max(0, h - OPEN_HOUR))];
    slot.count++;
    slot.net += t.totals.net;
    for (const d of t.totals.discounts) {
      const p = (promos[d.id] ??= { count: 0, amount: 0 });
      p.count++;
      p.amount += d.amount;
    }
    const shares = itemShares(t);
    t.lines.forEach((l, i) => {
      const item = MENU_BY_ID[l.itemId];
      if (!item) return;
      const s = itemMap.get(l.itemId) ?? { itemId: l.itemId, qty: 0, revenue: 0, profit: 0 };
      s.qty += l.qty;
      s.revenue += shares[i] ?? 0;
      s.profit += (shares[i] ?? 0) - unitCost(item, l.options) * l.qty;
      itemMap.set(l.itemId, s);
      byCategory[item.cat].qty += l.qty;
      byCategory[item.cat].revenue += shares[i] ?? 0;
    });
  }

  const top = [...itemMap.values()].sort((a, b) => b.revenue - a.revenue);
  const unsold = MENU.filter((m) => !itemMap.has(m.id)).map((m) => m.id);
  const cashSales = byMethod.cash.total;
  const expected = OPENING_FLOAT + cashSales;

  return {
    dayKey,
    txCount: txs.length,
    items: sum((t) => t.totals.items),
    gross,
    discount,
    net,
    service: sum((t) => t.totals.service),
    tax: sum((t) => t.totals.tax),
    rounding: sum((t) => t.totals.rounding),
    collected,
    cost,
    grossProfit: net - cost,
    margin: net > 0 ? (net - cost) / net : 0,
    avgTicket: txs.length ? collected / txs.length : 0,
    byMethod,
    byType,
    byCategory,
    byCashier,
    byHour,
    promos,
    voids: { count: voided.length, total: voided.reduce((s, t) => s + t.totals.total, 0) },
    top,
    unsold,
    soldOut: soldOutTimeline(all),
    cash: {
      float: OPENING_FLOAT,
      sales: cashSales,
      expected,
      counted: closing?.counted,
      variance: closing ? closing.counted - expected : undefined,
    },
    closing,
  };
}

export function busiestHour(r: DailyReport): { hour: number; count: number; share: number } | undefined {
  const best = [...r.byHour].sort((a, b) => b.count - a.count)[0];
  if (!best || best.count === 0) return undefined;
  return { hour: best.hour, count: best.count, share: best.count / Math.max(1, r.txCount) };
}

export function change(now: number, before: number): number | undefined {
  if (!before) return undefined;
  return (now - before) / before;
}
