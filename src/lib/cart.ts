import { MENU_BY_ID, findChoice, unitCost, type MenuItem } from "../data/menu";
import { roundTo100 } from "./money";

export type OrderType = "dinein" | "takeaway" | "ojol";
export type PayMethod = "cash" | "qris" | "card" | "ojol";
export type PromoId = "happyhour" | "pelajar" | "voucher";

export type Line = {
  /** Kunci unik baris: item + pilihan + catatan. */
  key: string;
  itemId: string;
  qty: number;
  options: string[];
  note?: string;
};

export type Settings = {
  /** Pajak restoran (PB1). */
  taxRate: number;
  /** Service charge, hanya untuk makan di tempat. */
  serviceRate: number;
  /** Selisih harga menu ojek online dibanding harga di kasir. */
  ojolMarkup: number;
};

export const DEFAULT_SETTINGS: Settings = { taxRate: 0.1, serviceRate: 0, ojolMarkup: 0.2 };

export type Discount = { id: PromoId; amount: number };

export type Totals = {
  items: number;
  subtotal: number;
  discounts: Discount[];
  discount: number;
  net: number;
  service: number;
  tax: number;
  rounding: number;
  total: number;
  /** HPP seluruh pesanan. */
  cost: number;
};

export const HAPPY_HOUR = { from: 14, to: 16, rate: 0.2 } as const;
export const PELAJAR = { rate: 0.1, cap: 15000 } as const;
export const VOUCHER = { amount: 10000, minSpend: 50000 } as const;

export function lineKey(itemId: string, options: string[], note?: string): string {
  return [itemId, [...options].sort().join("+"), note?.trim() ?? ""].join("|");
}

export function unitPrice(item: MenuItem, options: string[], type: OrderType, settings: Settings): number {
  let p = item.price;
  for (const o of options) p += findChoice(item, o)?.delta ?? 0;
  if (type === "ojol") p = Math.ceil((p * (1 + settings.ojolMarkup)) / 500) * 500;
  return p;
}

export function isHappyHour(hour: number): boolean {
  return hour >= HAPPY_HOUR.from && hour < HAPPY_HOUR.to;
}

export type PromoCheck = { ok: true } | { ok: false; reason: "ojol" | "minSpend" | "hours" | "noCoffee" };

/** Apakah promo boleh dipakai untuk pesanan ini, dan kalau tidak, mengapa. */
export function promoEligibility(
  id: PromoId,
  lines: Line[],
  ctx: { type: OrderType; hour: number; settings: Settings },
): PromoCheck {
  if (ctx.type === "ojol") return { ok: false, reason: "ojol" };
  if (id === "happyhour") {
    if (!isHappyHour(ctx.hour)) return { ok: false, reason: "hours" };
    if (!lines.some((l) => MENU_BY_ID[l.itemId]?.cat === "kopi")) return { ok: false, reason: "noCoffee" };
  }
  if (id === "voucher") {
    const sub = lines.reduce((s, l) => s + unitPrice(MENU_BY_ID[l.itemId], l.options, ctx.type, ctx.settings) * l.qty, 0);
    if (sub < VOUCHER.minSpend) return { ok: false, reason: "minSpend" };
  }
  return { ok: true };
}

/**
 * Hitung total pesanan. Urutannya mengikuti kebiasaan kasir di Indonesia:
 * subtotal, diskon, service charge (makan di tempat), PB1, lalu pembulatan ke Rp100.
 * Happy hour berlaku otomatis; promo lain dipilih kasir.
 */
export function computeTotals(
  lines: Line[],
  ctx: { type: OrderType; hour: number; promos: PromoId[]; settings: Settings },
): Totals {
  const { type, settings } = ctx;
  let subtotal = 0;
  let coffee = 0;
  let cost = 0;
  let items = 0;
  for (const l of lines) {
    const item = MENU_BY_ID[l.itemId];
    if (!item) continue;
    const gross = unitPrice(item, l.options, type, settings) * l.qty;
    subtotal += gross;
    if (item.cat === "kopi") coffee += gross;
    cost += unitCost(item, l.options) * l.qty;
    items += l.qty;
  }

  const discounts: Discount[] = [];
  const ok = (id: PromoId) => promoEligibility(id, lines, ctx).ok;
  if (ok("happyhour")) discounts.push({ id: "happyhour", amount: Math.round(coffee * HAPPY_HOUR.rate) });
  let remaining = subtotal - discounts.reduce((s, d) => s + d.amount, 0);
  if (ctx.promos.includes("pelajar") && ok("pelajar")) {
    const amount = Math.min(PELAJAR.cap, Math.round(remaining * PELAJAR.rate));
    discounts.push({ id: "pelajar", amount });
    remaining -= amount;
  }
  if (ctx.promos.includes("voucher") && ok("voucher")) {
    const amount = Math.min(remaining, VOUCHER.amount);
    discounts.push({ id: "voucher", amount });
    remaining -= amount;
  }
  const kept = discounts.filter((d) => d.amount > 0);
  const discount = kept.reduce((s, d) => s + d.amount, 0);
  const net = subtotal - discount;
  const service = type === "dinein" ? Math.round(net * settings.serviceRate) : 0;
  const tax = Math.round((net + service) * settings.taxRate);
  const raw = net + service + tax;
  const total = roundTo100(raw);
  return { items, subtotal, discounts: kept, discount, net, service, tax, rounding: total - raw, total, cost };
}

/** Tambahkan item ke keranjang; item dengan pilihan yang sama digabung. */
export function addLine(lines: Line[], itemId: string, options: string[], qty = 1, note?: string): Line[] {
  const key = lineKey(itemId, options, note);
  const found = lines.find((l) => l.key === key);
  if (found) return lines.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
  return [...lines, { key, itemId, qty, options: [...options], note: note?.trim() || undefined }];
}

export function setQty(lines: Line[], key: string, qty: number): Line[] {
  if (qty <= 0) return lines.filter((l) => l.key !== key);
  return lines.map((l) => (l.key === key ? { ...l, qty } : l));
}

/** Ganti pilihan/catatan sebuah baris; bila hasilnya sama dengan baris lain, keduanya digabung. */
export function replaceLine(lines: Line[], key: string, next: { options: string[]; note?: string; qty: number }): Line[] {
  const rest = lines.filter((l) => l.key !== key);
  if (next.qty <= 0) return rest;
  const old = lines.find((l) => l.key === key);
  if (!old) return lines;
  const merged = addLine(rest, old.itemId, next.options, next.qty, next.note);
  // pertahankan urutan: letakkan baris baru di posisi lama bila tidak tergabung
  const newKey = lineKey(old.itemId, next.options, next.note);
  const idx = lines.findIndex((l) => l.key === key);
  if (rest.some((l) => l.key === newKey)) return merged;
  const line = merged.find((l) => l.key === newKey)!;
  const without = merged.filter((l) => l.key !== newKey);
  without.splice(idx, 0, line);
  return without;
}
