import { INGREDIENTS, type IngredientId, type Usage } from "../data/ingredients";
import { MENU, MENU_BY_ID, usageOf, type MenuItem } from "../data/menu";
import type { Line } from "./cart";
import type { Tx } from "./types";

export type StockLevels = Record<IngredientId, number>;

export function morningStock(): StockLevels {
  return Object.fromEntries(INGREDIENTS.map((i) => [i.id, i.morningStock])) as StockLevels;
}

export function addUsage(into: Usage, u: Usage, times = 1): Usage {
  for (const [k, v] of Object.entries(u)) {
    const key = k as IngredientId;
    into[key] = (into[key] ?? 0) + (v ?? 0) * times;
  }
  return into;
}

export function linesUsage(lines: Line[]): Usage {
  const out: Usage = {};
  for (const l of lines) {
    const item = MENU_BY_ID[l.itemId];
    if (item) addUsage(out, usageOf(item, l.options), l.qty);
  }
  return out;
}

/** Transaksi yang dibatalkan dianggap tidak dibuat, jadi tidak memakai bahan. */
export function usageOfTxs(txs: Tx[]): Usage {
  const out: Usage = {};
  for (const t of txs) if (!t.voided) addUsage(out, linesUsage(t.lines));
  return out;
}

export function remaining(base: StockLevels, used: Usage, restock: Partial<StockLevels> = {}): StockLevels {
  const out = { ...base };
  for (const i of INGREDIENTS) out[i.id] = base[i.id] + (restock[i.id] ?? 0) - (used[i.id] ?? 0);
  return out;
}

/** Berapa porsi item ini yang masih bisa dibuat dari stok sekarang (dengan pilihan bawaan). */
export function portionsLeft(item: MenuItem, levels: StockLevels, options: string[] = []): number {
  let n = Infinity;
  for (const [k, v] of Object.entries(usageOf(item, options))) {
    if (!v || v <= 0) continue;
    n = Math.min(n, Math.floor(levels[k as IngredientId] / v));
  }
  return n === Infinity ? 99 : Math.max(0, n);
}

/** Apakah stok cukup untuk semua baris sekaligus. */
export function canFulfil(lines: Line[], levels: StockLevels): boolean {
  const need = linesUsage(lines);
  return Object.entries(need).every(([k, v]) => (v ?? 0) <= 0 || levels[k as IngredientId] >= (v ?? 0));
}

export type SoldOut = { itemId: string; at: number };

/** Kapan setiap menu habis pada hari itu (urut waktu). */
export function soldOutTimeline(txs: Tx[], base: StockLevels = morningStock()): SoldOut[] {
  const levels = { ...base };
  const out: SoldOut[] = [];
  const seen = new Set<string>();
  for (const t of [...txs].sort((a, b) => a.at - b.at)) {
    if (t.voided) continue;
    const u = linesUsage(t.lines);
    for (const [k, v] of Object.entries(u)) levels[k as IngredientId] -= v ?? 0;
    for (const item of MENU) {
      if (seen.has(item.id)) continue;
      if (portionsLeft(item, levels) === 0) {
        seen.add(item.id);
        out.push({ itemId: item.id, at: t.at });
      }
    }
  }
  return out;
}
