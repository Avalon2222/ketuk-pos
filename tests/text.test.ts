import { describe, expect, it } from "vitest";
import { insights } from "../src/lib/insights";
import { TEXT } from "../src/lib/i18n";
import { receiptText, reportText, waLink } from "../src/lib/messages";
import { rp } from "../src/lib/money";
import { buildReport } from "../src/lib/report";
import { closingFor, generateDay } from "../src/lib/seed";
import { DEFAULT_SETTINGS } from "../src/lib/cart";

function shape(v: unknown): unknown {
  if (typeof v === "function") return "fn";
  if (Array.isArray(v)) return v.map(shape);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape((v as Record<string, unknown>)[k])]));
  return typeof v;
}

const DAY = "2026-12-13";
const txs = generateDay(DAY);
const report = buildReport(DAY, txs, closingFor(DAY, txs));
const lastWeek = buildReport("2026-12-06", generateDay("2026-12-06"));

describe("teks dua bahasa", () => {
  it("bahasa Indonesia dan Inggris punya kunci yang sama", () => {
    expect(shape(TEXT.en)).toEqual(shape(TEXT.id));
  });

  it("format rupiah mengikuti bahasa", () => {
    expect(rp(62300, "id")).toBe("Rp 62.300");
    expect(rp(62300, "en")).toBe("Rp62,300");
    expect(rp(-500, "id")).toBe("-Rp 500");
  });

  it("teks repo tidak memakai bahasa gaul", () => {
    const all = JSON.stringify(TEXT.id, (_k, v) => (typeof v === "function" ? v(1, "x", "y", "z") : v));
    expect(all).not.toMatch(/\b(gw|gue|lu|bro|aja|bikin|gampang|cuma|banget|nggak)\b/i);
  });
});

describe("pesan WhatsApp", () => {
  it("laporan harian memuat angka utama dalam dua bahasa", () => {
    const id = reportText(report, lastWeek, TEXT.id, "id");
    expect(id).toContain(rp(report.net, "id"));
    expect(id).toContain("Laporan harian Kedai Teduh");
    const en = reportText(report, lastWeek, TEXT.en, "en");
    expect(en).toContain(rp(report.net, "en"));
    expect(en).toContain("Daily report");
  });

  it("struk memuat total dan kembalian", () => {
    const cash = txs.find((t) => t.method === "cash" && t.paid > t.totals.total)!;
    const text = receiptText(cash, TEXT.id, "id", DEFAULT_SETTINGS);
    expect(text).toContain(rp(cash.totals.total, "id"));
    expect(text).toContain(rp(cash.paid - cash.totals.total, "id"));
  });

  it("tautan WhatsApp tidak pernah mengarah ke nomor tertentu", () => {
    expect(waLink("halo")).toBe("https://wa.me/?text=halo");
  });

  it("catatan otomatis tersedia di kedua bahasa", () => {
    const id = insights(report, lastWeek, "id");
    const en = insights(report, lastWeek, "en");
    expect(id.length).toBeGreaterThanOrEqual(3);
    expect(en).toHaveLength(id.length);
    expect(id[0].text).toMatch(/dibanding Minggu lalu/);
  });
});
