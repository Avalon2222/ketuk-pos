import type { Lang } from "./i18n-types";

/** Kedai berada di Malang, jadi seluruh jam memakai WIB (UTC+7). */
const OFFSET = 7 * 3600_000;
export const OPEN_HOUR = 7;
export const CLOSE_HOUR = 22;
/** Jam laporan harian dikirim otomatis ke WhatsApp pemilik. */
export const REPORT_HOUR = 22;
export const REPORT_MINUTE = 5;

export type WibParts = { y: number; m: number; d: number; h: number; min: number; dow: number };

export function wib(ms: number): WibParts {
  const t = new Date(ms + OFFSET);
  return {
    y: t.getUTCFullYear(),
    m: t.getUTCMonth() + 1,
    d: t.getUTCDate(),
    h: t.getUTCHours(),
    min: t.getUTCMinutes(),
    dow: t.getUTCDay(),
  };
}

/** Waktu WIB pada tanggal (YYYY-MM-DD) dan jam tertentu, sebagai epoch ms. */
export function wibTime(dayKey: string, h: number, min = 0, sec = 0): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  return Date.UTC(y, m - 1, d, h, min, sec) - OFFSET;
}

export function dayKey(ms: number): string {
  const p = wib(ms);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

export function addDays(key: string, n: number): string {
  return dayKey(wibTime(key, 12) + n * 86400_000);
}

export function dowOf(key: string): number {
  return wib(wibTime(key, 12)).dow;
}

export function hourOf(ms: number): number {
  return wib(ms).h;
}

export function clock(ms: number, lang: Lang, withSeconds = false): string {
  const t = new Date(ms + OFFSET);
  const hh = String(t.getUTCHours()).padStart(2, "0");
  const mm = String(t.getUTCMinutes()).padStart(2, "0");
  const ss = String(t.getUTCSeconds()).padStart(2, "0");
  const sep = lang === "id" ? "." : ":";
  return withSeconds ? `${hh}${sep}${mm}${sep}${ss}` : `${hh}${sep}${mm}`;
}

export function formatDay(key: string, lang: Lang, style: "long" | "short" | "weekday" = "long"): string {
  const d = new Date(wibTime(key, 12));
  const loc = lang === "id" ? "id-ID" : "en-GB";
  const opts: Intl.DateTimeFormatOptions =
    style === "long"
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      : style === "short"
        ? { day: "numeric", month: "short" }
        : { weekday: "short" };
  return new Intl.DateTimeFormat(loc, { ...opts, timeZone: "Asia/Jakarta" }).format(d);
}

export function minutesBetween(a: number, b: number): number {
  return Math.floor((b - a) / 60_000);
}
