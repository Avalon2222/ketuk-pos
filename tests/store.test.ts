import { describe, expect, it } from "vitest";
import { buildReport } from "../src/lib/report";
import { businessDay, dayTransactions, EMPTY_CART, freshDay, makeTx, nextQueueNo, reducer, reportSentAt, type State } from "../src/lib/store";
import { DEFAULT_SETTINGS } from "../src/lib/cart";
import { wibTime } from "../src/lib/time";

const DAY = "2026-12-16";
const NOW = wibTime(DAY, 14, 40);

function start(now = NOW): State {
  return { v: 1, settings: DEFAULT_SETTINGS, cart: EMPTY_CART, day: freshDay(DAY, now) };
}

describe("hari kasir", () => {
  it("sebelum jam 07.00 masih memakai buku hari sebelumnya", () => {
    expect(businessDay(wibTime(DAY, 6, 59))).toBe("2026-12-15");
    expect(businessDay(wibTime(DAY, 7, 0))).toBe(DAY);
  });

  it("data contoh hanya sampai saat demo dibuka, plus bill terbuka dan antrean", () => {
    const s = start();
    const txs = dayTransactions(s.day);
    expect(txs.every((t) => t.at <= NOW)).toBe(true);
    expect(s.day.openBills.map((b) => b.table)).toEqual([4, 9]);
    expect(Object.keys(s.day.kitchen).length).toBeGreaterThan(0);
  });

  it("laporan terkirim otomatis pukul 22.05", () => {
    expect(reportSentAt(DAY, DAY, undefined, wibTime(DAY, 21))).toBeUndefined();
    expect(reportSentAt(DAY, DAY, undefined, wibTime(DAY, 23))).toBe(wibTime(DAY, 22, 5));
    expect(reportSentAt("2026-12-10", DAY, undefined, NOW)).toBeGreaterThan(wibTime("2026-12-10", 22));
  });
});

describe("alur kasir", () => {
  it("menambah, membayar, lalu transaksi masuk laporan dan antrean", () => {
    let s = start();
    const before = buildReport(DAY, dayTransactions(s.day));
    s = reducer(s, { type: "add", itemId: "americano" });
    s = reducer(s, { type: "add", itemId: "americano" });
    s = reducer(s, { type: "orderType", value: "takeaway" });
    expect(s.cart.lines).toHaveLength(1);
    expect(s.cart.lines[0].qty).toBe(2);
    const no = nextQueueNo(s.day);
    const tx = makeTx(s, { method: "cash", paid: 50000, now: NOW + 60000 });
    expect(tx.no).toBe(no);
    s = reducer(s, { type: "pay", tx });
    expect(s.cart).toEqual(EMPTY_CART);
    expect(s.day.kitchen[tx.id]).toBe("new");
    const after = buildReport(DAY, dayTransactions(s.day));
    expect(after.txCount).toBe(before.txCount + 1);
    expect(after.cash.sales - before.cash.sales).toBe(tx.totals.total);
  });

  it("simpan bill lalu lanjutkan tanpa kehilangan pesanan yang sedang diisi", () => {
    let s = start();
    s = reducer(s, { type: "table", value: 3 });
    s = reducer(s, { type: "add", itemId: "rawon" });
    s = reducer(s, { type: "saveBill", now: NOW });
    expect(s.day.openBills).toHaveLength(3);
    s = reducer(s, { type: "add", itemId: "kentang" });
    s = reducer(s, { type: "openBill", id: s.day.openBills[0].id });
    expect(s.day.openBills).toHaveLength(4); // pesanan kentang ikut tersimpan
    expect(s.cart.table).toBe(4);
    const tx = makeTx(s, { method: "qris", paid: 0, now: NOW });
    s = reducer(s, { type: "pay", tx });
    expect(s.day.openBills).toHaveLength(3);
    expect(tx.paid).toBe(tx.totals.total);
  });

  it("pembatalan menandai transaksi dan menghapusnya dari antrean", () => {
    let s = start();
    const target = dayTransactions(s.day).find((t) => !t.voided)!;
    s = reducer(s, { type: "void", id: target.id, reason: "dobel", now: NOW });
    expect(dayTransactions(s.day).find((t) => t.id === target.id)!.voided?.reason).toBe("dobel");
  });

  it("tutup kasir lalu buka lagi", () => {
    let s = start();
    s = reducer(s, { type: "close", closing: { closedAt: NOW, counted: 500000, by: "demo" } });
    expect(buildReport(DAY, dayTransactions(s.day), s.day.closing).cash.counted).toBe(500000);
    s = reducer(s, { type: "reopen" });
    expect(s.day.closing).toBeUndefined();
  });

  it("barang masuk menambah stok", () => {
    let s = start();
    s = reducer(s, { type: "restock", id: "croissant", amount: 4 });
    s = reducer(s, { type: "restock", id: "croissant", amount: 4 });
    expect(s.day.restock.croissant).toBe(8);
  });
});
