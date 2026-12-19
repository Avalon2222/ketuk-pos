import { describe, expect, it } from "vitest";
import { MENU_BY_ID } from "../src/data/menu";
import { addLine, computeTotals, DEFAULT_SETTINGS, lineKey, replaceLine, setQty, unitPrice, type Line } from "../src/lib/cart";
import { cashSuggestions, roundTo100 } from "../src/lib/money";

const S = DEFAULT_SETTINGS;
const line = (itemId: string, qty = 1, options: string[] = []): Line => ({ key: lineKey(itemId, options), itemId, qty, options });

describe("harga", () => {
  it("menambahkan harga pilihan ke harga menu", () => {
    expect(unitPrice(MENU_BY_ID["cafe-latte"], ["es", "shot", "oat"], "dinein", S)).toBe(26000 + 6000 + 8000);
  });

  it("harga ojol naik 20% lalu dibulatkan ke atas per Rp500", () => {
    expect(unitPrice(MENU_BY_ID["kopi-susu-teduh"], [], "ojol", S)).toBe(26500); // 22.000 x 1,2 = 26.400
    expect(unitPrice(MENU_BY_ID["es-teh"], [], "ojol", S)).toBe(10000); // 9.600 -> 10.000
  });
});

describe("total pesanan", () => {
  it("happy hour memotong 20% hanya untuk kopi pada jam 14 sampai 16", () => {
    const lines = [line("americano"), line("pisang-goreng")];
    const at15 = computeTotals(lines, { type: "dinein", hour: 15, promos: [], settings: S });
    expect(at15.discounts).toEqual([{ id: "happyhour", amount: 4000 }]);
    const at16 = computeTotals(lines, { type: "dinein", hour: 16, promos: [], settings: S });
    expect(at16.discount).toBe(0);
  });

  it("promo tidak berlaku untuk pesanan ojol", () => {
    const t = computeTotals([line("americano", 3)], { type: "ojol", hour: 15, promos: ["pelajar", "voucher"], settings: S });
    expect(t.discount).toBe(0);
  });

  it("diskon pelajar 10% dengan batas Rp15.000", () => {
    const small = computeTotals([line("rawon")], { type: "dinein", hour: 10, promos: ["pelajar"], settings: S });
    expect(small.discount).toBe(3000);
    const big = computeTotals([line("rawon", 10)], { type: "dinein", hour: 10, promos: ["pelajar"], settings: S });
    expect(big.discount).toBe(15000);
  });

  it("voucher butuh belanja minimal Rp50.000", () => {
    const no = computeTotals([line("rawon")], { type: "takeaway", hour: 10, promos: ["voucher"], settings: S });
    expect(no.discount).toBe(0);
    const yes = computeTotals([line("rawon", 2)], { type: "takeaway", hour: 10, promos: ["voucher"], settings: S });
    expect(yes.discounts).toEqual([{ id: "voucher", amount: 10000 }]);
  });

  it("service charge hanya untuk makan di tempat, PB1 dihitung setelahnya, total dibulatkan ke Rp100", () => {
    const settings = { ...S, serviceRate: 0.05 };
    const dine = computeTotals([line("nasi-goreng"), line("es-teh")], { type: "dinein", hour: 10, promos: [], settings });
    expect(dine.subtotal).toBe(33000);
    expect(dine.service).toBe(1650);
    expect(dine.tax).toBe(3465);
    expect(dine.total).toBe(38100);
    expect(dine.rounding).toBe(38100 - (33000 + 1650 + 3465));
    const take = computeTotals([line("nasi-goreng"), line("es-teh")], { type: "takeaway", hour: 10, promos: [], settings });
    expect(take.service).toBe(0);
    expect(take.total % 100).toBe(0);
  });

  it("HPP dihitung dari resep dan pilihan", () => {
    const plain = computeTotals([line("cafe-latte")], { type: "dinein", hour: 10, promos: [], settings: S });
    const shot = computeTotals([line("cafe-latte", 1, ["shot"])], { type: "dinein", hour: 10, promos: [], settings: S });
    expect(shot.cost - plain.cost).toBe(18 * 230);
    expect(plain.cost).toBeLessThan(plain.subtotal);
  });
});

describe("keranjang", () => {
  it("menggabungkan item dengan pilihan yang sama", () => {
    let l = addLine([], "americano", ["es"]);
    l = addLine(l, "americano", ["es"]);
    l = addLine(l, "americano", ["panas"]);
    expect(l.map((x) => x.qty)).toEqual([2, 1]);
  });

  it("jumlah nol menghapus baris", () => {
    const l = addLine([], "kentang", []);
    expect(setQty(l, l[0].key, 0)).toEqual([]);
  });

  it("mengubah pilihan bisa menggabungkan baris dan menjaga urutan", () => {
    let l = addLine([], "americano", ["es"]);
    l = addLine(l, "kentang", []);
    l = addLine(l, "americano", ["panas"]);
    const changed = replaceLine(l, l[2].key, { options: ["es"], qty: 1 });
    expect(changed).toHaveLength(2);
    expect(changed[0].qty).toBe(2);
    const reordered = replaceLine(l, l[0].key, { options: ["es"], qty: 1, note: "es sedikit" });
    expect(reordered[0].note).toBe("es sedikit");
    expect(reordered[1].itemId).toBe("kentang");
  });
});

describe("uang tunai", () => {
  it("menyarankan uang pas lalu pecahan yang umum", () => {
    expect(cashSuggestions(62300)).toEqual([62300, 64000, 65000, 70000, 80000]);
    expect(cashSuggestions(100000)[0]).toBe(100000);
    expect(roundTo100(12345)).toBe(12300);
    expect(roundTo100(12350)).toBe(12400);
  });
});
