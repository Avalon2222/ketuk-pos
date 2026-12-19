import { useEffect, useMemo, useReducer } from "react";
import { MENU_BY_ID, defaultOptions } from "../data/menu";
import {
  addLine,
  computeTotals,
  DEFAULT_SETTINGS,
  replaceLine,
  setQty,
  type Line,
  type OrderType,
  type PayMethod,
  type PromoId,
  type Settings,
} from "./cart";
import { buildReport, type DailyReport } from "./report";
import { generateDay, closingFor } from "./seed";
import { morningStock, remaining, usageOfTxs, type StockLevels } from "./stock";
import { addDays, CLOSE_HOUR, dayKey, hourOf, OPEN_HOUR, REPORT_HOUR, REPORT_MINUTE, wibTime } from "./time";
import type { DayClosing, Tx, VoidReason } from "./types";

export const STORAGE_KEY = "ketuk-pos:v1";

export type KitchenStatus = "new" | "making" | "ready" | "done";

export type OpenBill = {
  id: string;
  type: OrderType;
  table?: number;
  customer?: string;
  lines: Line[];
  promos: PromoId[];
  createdAt: number;
};

export type Cart = {
  lines: Line[];
  type: OrderType;
  table?: number;
  customer: string;
  promos: PromoId[];
  /** Bill terbuka yang sedang dilanjutkan. */
  billId?: string;
};

export type DayState = {
  dayKey: string;
  /** Transaksi contoh dimasukkan sampai waktu ini (saat demo pertama dibuka hari itu). */
  seededUntil: number;
  userTx: Tx[];
  voids: Record<string, { at: number; reason: VoidReason }>;
  kitchen: Record<string, KitchenStatus>;
  restock: Partial<StockLevels>;
  closing?: DayClosing;
  openBills: OpenBill[];
};

export type State = { v: 1; day: DayState; settings: Settings; cart: Cart };

export const EMPTY_CART: Cart = { lines: [], type: "dinein", table: undefined, customer: "", promos: [] };

/** Sebelum jam buka, kasir masih menampilkan buku hari sebelumnya. */
export function businessDay(now: number): string {
  const today = dayKey(now);
  return hourOf(now) < OPEN_HOUR ? addDays(today, -1) : today;
}

const seedCache = new Map<string, Tx[]>();
export function seededDay(key: string): Tx[] {
  let txs = seedCache.get(key);
  if (!txs) {
    txs = generateDay(key);
    seedCache.set(key, txs);
  }
  return txs;
}

export function freshDay(key: string, now: number): DayState {
  const until = Math.min(now, wibTime(key, CLOSE_HOUR));
  const seeded = seededDay(key).filter((t) => t.at <= until);
  // Pesanan contoh yang baru masuk masih ada di antrean dapur.
  const kitchen: Record<string, KitchenStatus> = {};
  for (const t of seeded.slice(-6)) {
    const age = (now - t.at) / 60_000;
    if (age > 20 || t.voided) continue;
    kitchen[t.id] = age < 4 ? "new" : age < 9 ? "making" : "ready";
  }
  // Dua meja yang masih makan dan belum membayar.
  const openBills: OpenBill[] =
    until > wibTime(key, OPEN_HOUR, 30)
      ? [
          {
            id: `bill-${key}-a`,
            type: "dinein",
            table: 4,
            customer: "Nadia",
            lines: [
              { key: "", itemId: "kopi-susu-teduh", qty: 2, options: defaultOptions(MENU_BY_ID["kopi-susu-teduh"]) },
              { key: "", itemId: "pisang-goreng", qty: 1, options: [] },
            ].map((l) => ({ ...l, key: `${l.itemId}|${[...l.options].sort().join("+")}|` })),
            promos: [],
            createdAt: Math.max(wibTime(key, OPEN_HOUR), until - 18 * 60_000),
          },
          {
            id: `bill-${key}-b`,
            type: "dinein",
            table: 9,
            lines: [
              { key: "", itemId: "rawon", qty: 1, options: [] },
              { key: "", itemId: "es-teh", qty: 2, options: defaultOptions(MENU_BY_ID["es-teh"]) },
              { key: "", itemId: "tahu-walik", qty: 1, options: [] },
            ].map((l) => ({ ...l, key: `${l.itemId}|${[...l.options].sort().join("+")}|` })),
            promos: [],
            createdAt: Math.max(wibTime(key, OPEN_HOUR), until - 7 * 60_000),
          },
        ]
      : [];
  return { dayKey: key, seededUntil: until, userTx: [], voids: {}, kitchen, restock: {}, openBills };
}

export function initialState(now: number): State {
  const key = businessDay(now);
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.v === 1 && s.day?.dayKey === key) return { ...s, cart: s.cart ?? EMPTY_CART };
      if (s.v === 1) return { v: 1, settings: s.settings ?? DEFAULT_SETTINGS, cart: EMPTY_CART, day: freshDay(key, now) };
    }
  } catch {
    /* data rusak: mulai dari awal */
  }
  return { v: 1, settings: DEFAULT_SETTINGS, cart: EMPTY_CART, day: freshDay(key, now) };
}

export type Action =
  | { type: "add"; itemId: string; options?: string[]; qty?: number; note?: string }
  | { type: "qty"; key: string; qty: number }
  | { type: "editLine"; key: string; options: string[]; note?: string; qty: number }
  | { type: "orderType"; value: OrderType }
  | { type: "table"; value?: number }
  | { type: "customer"; value: string }
  | { type: "promo"; id: PromoId }
  | { type: "clearCart" }
  | { type: "saveBill"; now: number }
  | { type: "openBill"; id: string }
  | { type: "pay"; tx: Tx }
  | { type: "void"; id: string; reason: VoidReason; now: number }
  | { type: "kitchen"; id: string; status: KitchenStatus }
  | { type: "restock"; id: keyof StockLevels; amount: number }
  | { type: "close"; closing: DayClosing }
  | { type: "reopen" }
  | { type: "settings"; value: Partial<Settings> }
  | { type: "newDay"; now: number }
  | { type: "reset"; now: number };

function withCart(s: State, cart: Partial<Cart>): State {
  return { ...s, cart: { ...s.cart, ...cart } };
}

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "add": {
      const item = MENU_BY_ID[a.itemId];
      if (!item) return s;
      return withCart(s, { lines: addLine(s.cart.lines, a.itemId, a.options ?? defaultOptions(item), a.qty ?? 1, a.note) });
    }
    case "qty":
      return withCart(s, { lines: setQty(s.cart.lines, a.key, a.qty) });
    case "editLine":
      return withCart(s, { lines: replaceLine(s.cart.lines, a.key, { options: a.options, note: a.note, qty: a.qty }) });
    case "orderType":
      return withCart(s, {
        type: a.value,
        table: a.value === "dinein" ? s.cart.table : undefined,
        promos: a.value === "ojol" ? [] : s.cart.promos,
      });
    case "table":
      return withCart(s, { table: a.value });
    case "customer":
      return withCart(s, { customer: a.value });
    case "promo": {
      const has = s.cart.promos.includes(a.id);
      return withCart(s, { promos: has ? s.cart.promos.filter((p) => p !== a.id) : [...s.cart.promos, a.id] });
    }
    case "clearCart": {
      const openBills = s.cart.billId ? s.day.openBills.filter((b) => b.id !== s.cart.billId) : s.day.openBills;
      return { ...s, cart: EMPTY_CART, day: { ...s.day, openBills } };
    }
    case "saveBill": {
      if (s.cart.lines.length === 0) return s;
      const id = s.cart.billId ?? `bill-${a.now}`;
      const bill: OpenBill = {
        id,
        type: s.cart.type,
        table: s.cart.table,
        customer: s.cart.customer.trim() || undefined,
        lines: s.cart.lines,
        promos: s.cart.promos,
        createdAt: s.day.openBills.find((b) => b.id === id)?.createdAt ?? a.now,
      };
      const others = s.day.openBills.filter((b) => b.id !== id);
      return { ...s, cart: EMPTY_CART, day: { ...s.day, openBills: [...others, bill] } };
    }
    case "openBill": {
      const bill = s.day.openBills.find((b) => b.id === a.id);
      if (!bill) return s;
      // Pesanan yang sedang diisi disimpan dulu sebagai bill agar tidak hilang.
      let openBills = s.day.openBills;
      if (s.cart.lines.length > 0 && s.cart.billId !== a.id) {
        const id = s.cart.billId ?? `bill-${Date.now()}`;
        openBills = [
          ...openBills.filter((b) => b.id !== id),
          {
            id,
            type: s.cart.type,
            table: s.cart.table,
            customer: s.cart.customer.trim() || undefined,
            lines: s.cart.lines,
            promos: s.cart.promos,
            createdAt: Date.now(),
          },
        ];
      }
      return {
        ...s,
        day: { ...s.day, openBills },
        cart: { lines: bill.lines, type: bill.type, table: bill.table, customer: bill.customer ?? "", promos: bill.promos, billId: bill.id },
      };
    }
    case "pay": {
      const openBills = s.cart.billId ? s.day.openBills.filter((b) => b.id !== s.cart.billId) : s.day.openBills;
      return {
        ...s,
        cart: EMPTY_CART,
        day: {
          ...s.day,
          userTx: [...s.day.userTx, a.tx],
          kitchen: { ...s.day.kitchen, [a.tx.id]: "new" },
          openBills,
        },
      };
    }
    case "void": {
      const user = s.day.userTx.find((t) => t.id === a.id);
      const kitchen = { ...s.day.kitchen };
      delete kitchen[a.id];
      if (user) {
        return {
          ...s,
          day: {
            ...s.day,
            kitchen,
            userTx: s.day.userTx.map((t) => (t.id === a.id ? { ...t, voided: { at: a.now, reason: a.reason } } : t)),
          },
        };
      }
      return { ...s, day: { ...s.day, kitchen, voids: { ...s.day.voids, [a.id]: { at: a.now, reason: a.reason } } } };
    }
    case "kitchen":
      return { ...s, day: { ...s.day, kitchen: { ...s.day.kitchen, [a.id]: a.status } } };
    case "restock":
      return {
        ...s,
        day: { ...s.day, restock: { ...s.day.restock, [a.id]: (s.day.restock[a.id] ?? 0) + a.amount } },
      };
    case "close":
      return { ...s, day: { ...s.day, closing: a.closing } };
    case "reopen":
      return { ...s, day: { ...s.day, closing: undefined } };
    case "settings":
      return { ...s, settings: { ...s.settings, ...a.value } };
    case "newDay":
      return { ...s, cart: EMPTY_CART, day: freshDay(businessDay(a.now), a.now) };
    case "reset":
      return { v: 1, settings: DEFAULT_SETTINGS, cart: EMPTY_CART, day: freshDay(businessDay(a.now), a.now) };
  }
}

/** Semua transaksi hari berjalan: data contoh sampai saat demo dibuka, ditambah transaksi kasir. */
export function dayTransactions(day: DayState): Tx[] {
  const seeded = seededDay(day.dayKey)
    .filter((t) => t.at <= day.seededUntil)
    .map((t) => (day.voids[t.id] ? { ...t, voided: day.voids[t.id] } : t));
  return [...seeded, ...day.userTx].sort((a, b) => a.at - b.at);
}

export function nextQueueNo(day: DayState): number {
  const seeded = seededDay(day.dayKey).filter((t) => t.at <= day.seededUntil).length;
  return seeded + day.userTx.length + 1;
}

export function stockLevels(day: DayState, txs: Tx[]): StockLevels {
  return remaining(morningStock(), usageOfTxs(txs), day.restock);
}

/** Kapan laporan hari itu terkirim ke pemilik (atau undefined bila belum). */
export function reportSentAt(key: string, today: string, closing: DayClosing | undefined, now: number): number | undefined {
  if (closing) return closing.closedAt;
  if (key !== today) return closingFor(key, seededDay(key)).closedAt;
  const auto = wibTime(key, REPORT_HOUR, REPORT_MINUTE);
  return now >= auto ? auto : undefined;
}

const reportCache = new Map<string, DailyReport>();
export function pastReport(key: string): DailyReport {
  let r = reportCache.get(key);
  if (!r) {
    const txs = seededDay(key);
    r = buildReport(key, txs, closingFor(key, txs));
    reportCache.set(key, r);
  }
  return r;
}

export function usePos(now: number) {
  const [state, dispatch] = useReducer(reducer, now, initialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* penyimpanan penuh atau mode privat: demo tetap jalan */
    }
  }, [state]);

  // Ganti hari otomatis bila tab dibiarkan terbuka melewati jam buka berikutnya.
  const bday = businessDay(now);
  useEffect(() => {
    if (bday !== state.day.dayKey) dispatch({ type: "newDay", now: Date.now() });
  }, [bday, state.day.dayKey]);

  const txs = useMemo(() => dayTransactions(state.day), [state.day]);
  const report = useMemo(() => buildReport(state.day.dayKey, txs, state.day.closing), [state.day.dayKey, txs, state.day.closing]);
  const stock = useMemo(() => stockLevels(state.day, txs), [state.day, txs]);
  const hour = hourOf(now);
  const totals = useMemo(
    () => computeTotals(state.cart.lines, { type: state.cart.type, hour, promos: state.cart.promos, settings: state.settings }),
    [state.cart, hour, state.settings],
  );

  return { state, dispatch, txs, report, stock, totals };
}

export function makeTx(
  s: State,
  input: { method: PayMethod; paid: number; now: number },
): Tx {
  const hour = hourOf(input.now);
  const totals = computeTotals(s.cart.lines, { type: s.cart.type, hour, promos: s.cart.promos, settings: s.settings });
  const no = nextQueueNo(s.day);
  return {
    id: `${s.day.dayKey}-u${no}`,
    no,
    at: input.now,
    type: s.cart.type,
    table: s.cart.type === "dinein" ? s.cart.table : undefined,
    customer: s.cart.customer.trim() || undefined,
    lines: s.cart.lines,
    promos: totals.discounts.map((d) => d.id).filter((id) => id !== "happyhour"),
    method: input.method,
    paid: input.method === "cash" ? input.paid : totals.total,
    totals,
    cashier: "demo",
    source: "user",
  };
}
