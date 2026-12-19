import { describe, expect, it } from "vitest";
import { INGREDIENTS } from "../src/data/ingredients";
import { MENU, OPTION_GROUPS, defaultOptions, usageOf } from "../src/data/menu";
import { buildReport } from "../src/lib/report";
import { closingFor, generateDay } from "../src/lib/seed";
import { morningStock, portionsLeft, remaining, soldOutTimeline, usageOfTxs } from "../src/lib/stock";
import { addDays, dowOf, hourOf, wibTime } from "../src/lib/time";
import { OPENING_FLOAT } from "../src/lib/types";

const DAY = "2026-12-12";
const days = Array.from({ length: 28 }, (_, i) => addDays("2026-12-19", -i));

describe("menu", () => {
  it("setiap grup pilihan dan bahan resep ada", () => {
    const ids = new Set(INGREDIENTS.map((i) => i.id));
    for (const m of MENU) {
      for (const g of m.groups) expect(OPTION_GROUPS[g], `${m.id}:${g}`).toBeDefined();
      for (const k of Object.keys(m.recipe)) expect(ids.has(k as never), `${m.id}:${k}`).toBe(true);
      expect(defaultOptions(m)).toHaveLength(m.groups.filter((g) => !OPTION_GROUPS[g].multi).length);
    }
  });

  it("ganti susu oat mengurangi pemakaian susu segar", () => {
    const latte = MENU.find((m) => m.id === "cafe-latte")!;
    expect(usageOf(latte, ["oat"])).toMatchObject({ susu: 40, oat: 160 });
  });
});

describe("data contoh", () => {
  it("selalu sama untuk tanggal yang sama", () => {
    expect(generateDay(DAY)).toEqual(generateDay(DAY));
    expect(generateDay(DAY)).not.toEqual(generateDay("2026-12-13"));
  });

  it("transaksi urut, bernomor, dan di dalam jam buka", () => {
    const txs = generateDay(DAY);
    expect(txs.length).toBeGreaterThan(80);
    txs.forEach((t, i) => {
      expect(t.no).toBe(i + 1);
      expect(t.lines.length).toBeGreaterThan(0);
      const h = hourOf(t.at);
      expect(h).toBeGreaterThanOrEqual(7);
      expect(h).toBeLessThan(22);
      if (i) expect(t.at).toBeGreaterThanOrEqual(txs[i - 1].at);
      if (t.method === "cash") expect(t.paid).toBeGreaterThanOrEqual(t.totals.total);
      else expect(t.paid).toBe(t.totals.total);
      expect(t.type === "ojol").toBe(t.method === "ojol");
    });
  });

  it("tidak pernah menjual melebihi stok bahan", () => {
    for (const d of days) {
      const left = remaining(morningStock(), usageOfTxs(generateDay(d)));
      for (const i of INGREDIENTS) expect(left[i.id], `${d}:${i.id}`).toBeGreaterThanOrEqual(0);
    }
  });

  it("akhir pekan lebih ramai daripada hari kerja", () => {
    const avg = (pred: (d: string) => boolean) => {
      const sel = days.filter(pred);
      return sel.reduce((s, d) => s + generateDay(d).length, 0) / sel.length;
    };
    const weekend = avg((d) => [0, 6].includes(dowOf(d)));
    const weekday = avg((d) => [1, 2, 3].includes(dowOf(d)));
    expect(weekend).toBeGreaterThan(weekday * 1.15);
  });

  it("menu yang habis tercatat jamnya", () => {
    const all = days.flatMap((d) => soldOutTimeline(generateDay(d)));
    expect(all.length).toBeGreaterThan(0);
    const croissant = MENU.find((m) => m.id === "croissant")!;
    expect(portionsLeft(croissant, { ...morningStock(), croissant: 0 })).toBe(0);
  });
});

describe("laporan harian", () => {
  const txs = generateDay(DAY);
  const r = buildReport(DAY, txs, closingFor(DAY, txs));

  it("pendapatan per menu dijumlahkan sama dengan penjualan bersih", () => {
    const sum = r.top.reduce((s, x) => s + x.revenue, 0);
    expect(Math.abs(sum - r.net)).toBeLessThan(1);
    const cat = Object.values(r.byCategory).reduce((s, x) => s + x.revenue, 0);
    expect(Math.abs(cat - r.net)).toBeLessThan(1);
  });

  it("rincian metode, jenis pesanan, dan jam cocok dengan total", () => {
    const valid = txs.filter((t) => !t.voided);
    expect(Object.values(r.byMethod).reduce((s, x) => s + x.total, 0)).toBe(r.collected);
    expect(Object.values(r.byType).reduce((s, x) => s + x.count, 0)).toBe(valid.length);
    expect(r.byHour.reduce((s, x) => s + x.count, 0)).toBe(r.txCount);
    expect(r.collected).toBe(r.net + r.service + r.tax + r.rounding);
    expect(r.grossProfit).toBe(r.net - r.cost);
  });

  it("uang di laci = modal awal + penjualan tunai", () => {
    expect(r.cash.expected).toBe(OPENING_FLOAT + r.byMethod.cash.total);
    expect(r.cash.variance).toBe(r.cash.counted! - r.cash.expected);
    expect(r.closing!.closedAt).toBeGreaterThan(wibTime(DAY, 22));
  });

  it("transaksi batal tidak dihitung sebagai penjualan", () => {
    const voided = { ...txs[0], voided: { at: txs[0].at + 60000, reason: "batal" as const } };
    const r2 = buildReport(DAY, [voided, ...txs.slice(1)]);
    const base = buildReport(DAY, txs);
    expect(r2.txCount).toBe(base.txCount - (txs[0].voided ? 0 : 1));
    expect(r2.voids.count).toBe(base.voids.count + (txs[0].voided ? 0 : 1));
  });
});
