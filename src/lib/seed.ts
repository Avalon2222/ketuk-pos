import { MENU, OPTION_GROUPS, type CategoryId, type MenuItem } from "../data/menu";
import { addLine, computeTotals, DEFAULT_SETTINGS, type Line, type OrderType, type PayMethod, type PromoId, type Settings } from "./cart";
import { cashSuggestions } from "./money";
import { rng, type Rng } from "./rng";
import { canFulfil, linesUsage, morningStock, type StockLevels } from "./stock";
import { CLOSE_HOUR, dowOf, OPEN_HOUR, wibTime } from "./time";
import { OPENING_FLOAT, type DayClosing, type Tx, type VoidReason } from "./types";

/**
 * Data contoh untuk Kedai Teduh. Setiap hari dibangkitkan dari tanggalnya sendiri,
 * jadi tanggal yang sama selalu menghasilkan transaksi yang sama.
 */

type Period = "pagi" | "siang" | "sore" | "malam";

const HOUR_WEIGHT: Record<number, number> = {
  7: 0.55, 8: 0.9, 9: 0.75, 10: 0.55, 11: 0.8, 12: 1.35, 13: 1.15,
  14: 0.85, 15: 1.0, 16: 1.05, 17: 0.8, 18: 0.85, 19: 1.25, 20: 1.3, 21: 0.8,
};
const PER_WEIGHT = 9;
const DOW_FACTOR = [1.3, 0.9, 0.92, 0.95, 1.0, 1.12, 1.38];

export function periodOf(h: number): Period {
  if (h < 11) return "pagi";
  if (h < 14) return "siang";
  if (h < 18) return "sore";
  return "malam";
}

const TYPE_MIX: Record<Period, [OrderType, number][]> = {
  pagi: [["dinein", 0.45], ["takeaway", 0.45], ["ojol", 0.1]],
  siang: [["dinein", 0.5], ["takeaway", 0.25], ["ojol", 0.25]],
  sore: [["dinein", 0.62], ["takeaway", 0.28], ["ojol", 0.1]],
  malam: [["dinein", 0.6], ["takeaway", 0.2], ["ojol", 0.2]],
};
const PARTY: Record<OrderType, [number, number][]> = {
  dinein: [[1, 0.4], [2, 0.35], [3, 0.15], [4, 0.1]],
  takeaway: [[1, 0.7], [2, 0.25], [3, 0.05]],
  ojol: [[1, 0.6], [2, 0.3], [3, 0.1]],
};
const P_DRINK: Record<Period, number> = { pagi: 0.95, siang: 0.85, sore: 0.97, malam: 0.9 };
const P_FOOD: Record<Period, number> = { pagi: 0.45, siang: 0.85, sore: 0.2, malam: 0.65 };
const P_SNACK: Record<Period, number> = { pagi: 0.2, siang: 0.08, sore: 0.42, malam: 0.28 };
const P_COFFEE: Record<Period, number> = { pagi: 0.7, siang: 0.45, sore: 0.65, malam: 0.45 };
const P_ICED: Record<Period, number> = { pagi: 0.45, siang: 0.75, sore: 0.7, malam: 0.55 };

const BOOST: Partial<Record<Period, Record<string, number>>> = {
  pagi: { "kopi-tubruk": 2.5, "nasi-pecel": 3, croissant: 2.5, rawon: 0.6, "wedang-jahe": 1.4 },
  siang: { "es-teh": 1.8, rawon: 1.4, bakso: 1.4, "ayam-geprek": 1.3 },
  sore: { v60: 1.5, "pisang-goreng": 1.5, "tahu-walik": 1.4, "matcha-latte": 1.3 },
  malam: { "wedang-jahe": 2, "nasi-goreng": 1.5, bakso: 1.5, kentang: 1.5, "roti-bakar": 1.6, "teh-tarik": 1.4 },
};

const NAMES = [
  "Dimas", "Ayu", "Rizky", "Nadia", "Fajar", "Putri", "Bagas", "Salsa", "Yoga", "Intan", "Reza", "Dewi",
  "Hanif", "Tari", "Ilham", "Wulan", "Arif", "Citra", "Galih", "Nisa", "Bima", "Laras", "Andre", "Mega",
];
const NOTES = ["Es sedikit", "Tanpa bawang goreng", "Sambal dipisah", "Gelas besar", "Kuah dipisah"];

function weightedPair<T>(r: Rng, pairs: [T, number][]): T {
  return r.weighted(pairs, (p) => p[1])[0];
}

function pickItem(r: Rng, cats: CategoryId[], period: Period): MenuItem {
  const pool = MENU.filter((m) => cats.includes(m.cat));
  return r.weighted(pool, (m) => m.pop * (BOOST[period]?.[m.id] ?? 1));
}

function pickOptions(r: Rng, item: MenuItem, period: Period): string[] {
  const out: string[] = [];
  for (const gid of item.groups) {
    const g = OPTION_GROUPS[gid];
    if (g.multi) {
      for (const c of g.choices) if (r.chance(0.07)) out.push(c.id);
      continue;
    }
    if (gid === "suhu") {
      const p = Math.min(0.95, P_ICED[period] + (item.defaults?.suhu === "es" ? 0.15 : 0));
      out.push(r.chance(p) ? "es" : "panas");
    } else if (gid === "gula") {
      out.push(weightedPair(r, [["normal", 0.78], ["kurang", 0.17], ["tanpa", 0.05]]));
    } else {
      const def = item.defaults?.[gid] ?? g.choices[0].id;
      out.push(r.weighted(g.choices, (c) => (c.id === def ? 4 : 1)).id);
    }
  }
  return out;
}

function buildOrder(r: Rng, h: number, type: OrderType, stock: StockLevels): Line[] {
  const period = periodOf(h);
  const persons = weightedPair(r, PARTY[type]);
  let lines: Line[] = [];
  const tryAdd = (cats: CategoryId[]) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const item = pickItem(r, cats, period);
      const opts = pickOptions(r, item, period);
      const note = r.chance(0.03) ? r.pick(NOTES) : undefined;
      const next = addLine(lines, item.id, opts, 1, note);
      if (canFulfil(next, stock)) {
        lines = next;
        return;
      }
    }
  };
  for (let p = 0; p < persons; p++) {
    if (r.chance(P_DRINK[period])) tryAdd(r.chance(P_COFFEE[period]) ? ["kopi"] : ["nonkopi"]);
    if (r.chance(P_FOOD[period])) tryAdd(["makanan"]);
    if (r.chance(P_SNACK[period] * (p === 0 ? 1 : 0.6))) tryAdd(["camilan"]);
  }
  if (lines.length === 0) tryAdd(["kopi", "nonkopi"]);
  return lines;
}

export function dayFactor(dayKey: string): number {
  const d = Number(dayKey.slice(8, 10));
  const payday = d >= 25 || d <= 2 ? 1.08 : 1;
  const r = rng(`factor:${dayKey}`);
  return DOW_FACTOR[dowOf(dayKey)] * payday * (0.9 + r.next() * 0.2);
}

/** Bangkitkan seluruh transaksi satu hari (07.00 sampai 22.00 WIB), urut waktu. */
export function generateDay(dayKey: string, settings: Settings = DEFAULT_SETTINGS): Tx[] {
  const r = rng(`day:${dayKey}`);
  const factor = dayFactor(dayKey);
  const times: number[] = [];
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
    const mean = HOUR_WEIGHT[h] * PER_WEIGHT * factor;
    const n = Math.max(0, Math.round(mean * (0.8 + r.next() * 0.4)));
    for (let i = 0; i < n; i++) times.push(wibTime(dayKey, h, r.int(0, 59), r.int(0, 59)));
  }
  times.sort((a, b) => a - b);

  const stock = morningStock();
  const txs: Tx[] = [];
  for (const at of times) {
    const h = Math.floor(((at - wibTime(dayKey, 0)) / 3600_000) % 24);
    const period = periodOf(h);
    const type = weightedPair(r, TYPE_MIX[period]);
    const lines = buildOrder(r, h, type, stock);
    if (lines.length === 0) continue;

    const promos: PromoId[] = [];
    if (type !== "ojol" && (period === "sore" || period === "malam") && r.chance(0.07)) promos.push("pelajar");
    if (type !== "ojol" && r.chance(0.08)) promos.push("voucher");
    const totals = computeTotals(lines, { type, hour: h, promos, settings });
    if (!promos.every((p) => totals.discounts.some((d) => d.id === p))) {
      promos.splice(0, promos.length, ...promos.filter((p) => totals.discounts.some((d) => d.id === p)));
    }

    const method: PayMethod =
      type === "ojol"
        ? "ojol"
        : weightedPair(r, [["cash", period === "pagi" ? 0.45 : 0.3], ["qris", 0.55], ["card", 0.15]]);
    let paid = totals.total;
    if (method === "cash") {
      const opts = cashSuggestions(totals.total);
      paid = r.chance(0.3) ? opts[0] : r.pick(opts.slice(1).length ? opts.slice(1) : opts);
    }
    const voided = r.chance(0.01)
      ? { at: at + r.int(1, 10) * 60_000, reason: r.pick<VoidReason>(["salahInput", "batal", "dobel"]) }
      : undefined;
    if (!voided) {
      for (const [k, v] of Object.entries(linesUsage(lines))) stock[k as keyof StockLevels] -= v ?? 0;
    }
    txs.push({
      id: "",
      no: 0,
      at,
      type,
      table: type === "dinein" ? r.int(1, 14) : undefined,
      customer: type !== "dinein" || r.chance(0.4) ? r.pick(NAMES) : undefined,
      lines,
      promos,
      method,
      paid,
      totals,
      cashier: h < 15 ? "sekar" : "bayu",
      source: "seed",
      voided,
    });
  }
  txs.forEach((t, i) => {
    t.no = i + 1;
    t.id = `${dayKey}-${t.no}`;
  });
  return txs;
}

/** Hasil tutup kasir untuk hari yang sudah lewat: uang dihitung, kadang ada selisih kecil. */
export function closingFor(dayKey: string, txs: Tx[]): DayClosing {
  const r = rng(`close:${dayKey}`);
  const cash = txs.filter((t) => !t.voided && t.method === "cash").reduce((s, t) => s + t.totals.total, 0);
  const variance = r.chance(0.8) ? 0 : r.pick([-5000, -2000, -500, 500, 1000, 2000]);
  return {
    closedAt: wibTime(dayKey, 22, r.int(2, 14)),
    counted: OPENING_FLOAT + cash + variance,
    by: "bayu",
  };
}
