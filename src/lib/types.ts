import type { Line, OrderType, PayMethod, PromoId, Totals } from "./cart";

export type CashierId = "sekar" | "bayu" | "demo";

export type VoidReason = "salahInput" | "batal" | "dobel";

export type Tx = {
  id: string;
  /** Nomor antrean hari itu, mulai dari 1. */
  no: number;
  at: number;
  type: OrderType;
  table?: number;
  customer?: string;
  lines: Line[];
  promos: PromoId[];
  method: PayMethod;
  /** Uang yang diterima (tunai) atau sama dengan total. */
  paid: number;
  totals: Totals;
  cashier: CashierId;
  source: "seed" | "user";
  voided?: { at: number; reason: VoidReason };
};

export type DayClosing = {
  closedAt: number;
  /** Uang di laci yang dihitung kasir saat tutup. */
  counted: number;
  /** Rincian pecahan yang dihitung (opsional). */
  breakdown?: Record<string, number>;
  by: CashierId;
};

export const OPENING_FLOAT = 300_000;

export function invoiceId(dayKey: string, no: number): string {
  return `TDH-${dayKey.slice(2).replaceAll("-", "")}-${String(no).padStart(4, "0")}`;
}
