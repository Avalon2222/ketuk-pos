import type { L } from "../lib/i18n-types";
import { INGREDIENT_BY_ID, type Usage } from "./ingredients";

export type CategoryId = "kopi" | "nonkopi" | "makanan" | "camilan";
export type Station = "bar" | "dapur";
export type Glyph = "cup" | "glass" | "tea" | "bowl" | "plate" | "snack" | "bread";

export const CATEGORIES: { id: CategoryId; name: L; station: Station }[] = [
  { id: "kopi", name: { id: "Kopi", en: "Coffee" }, station: "bar" },
  { id: "nonkopi", name: { id: "Non-kopi", en: "Non-coffee" }, station: "bar" },
  { id: "makanan", name: { id: "Makanan", en: "Meals" }, station: "dapur" },
  { id: "camilan", name: { id: "Camilan", en: "Snacks" }, station: "dapur" },
];

export type OptionChoice = { id: string; label: L; delta: number; uses?: Usage };
export type OptionGroup = {
  id: string;
  label: L;
  /** true = boleh pilih beberapa (tambahan), false = pilih satu. */
  multi: boolean;
  choices: OptionChoice[];
};

export const OPTION_GROUPS: Record<string, OptionGroup> = {
  suhu: {
    id: "suhu",
    label: { id: "Suhu", en: "Temperature" },
    multi: false,
    choices: [
      { id: "panas", label: { id: "Panas", en: "Hot" }, delta: 0 },
      { id: "es", label: { id: "Es", en: "Iced" }, delta: 0 },
    ],
  },
  gula: {
    id: "gula",
    label: { id: "Manis", en: "Sweetness" },
    multi: false,
    choices: [
      { id: "normal", label: { id: "Normal", en: "Regular" }, delta: 0 },
      { id: "kurang", label: { id: "Kurang manis", en: "Less sweet" }, delta: 0 },
      { id: "tanpa", label: { id: "Tanpa gula", en: "No sugar" }, delta: 0 },
    ],
  },
  pedas: {
    id: "pedas",
    label: { id: "Level pedas", en: "Spice level" },
    multi: false,
    choices: [
      { id: "p0", label: { id: "Tidak pedas", en: "Mild" }, delta: 0 },
      { id: "p1", label: { id: "Sedang", en: "Medium" }, delta: 0 },
      { id: "p2", label: { id: "Pedas", en: "Hot" }, delta: 0 },
      { id: "p3", label: { id: "Pedas mampus", en: "Extra hot" }, delta: 0 },
    ],
  },
  tambahKopi: {
    id: "tambahKopi",
    label: { id: "Tambahan", en: "Extras" },
    multi: true,
    choices: [
      { id: "shot", label: { id: "Ekstra shot", en: "Extra shot" }, delta: 6000, uses: { kopi: 18 } },
      { id: "oat", label: { id: "Ganti susu oat", en: "Swap to oat milk" }, delta: 8000, uses: { oat: 160, susu: -160 } },
    ],
  },
  tambahShot: {
    id: "tambahShot",
    label: { id: "Tambahan", en: "Extras" },
    multi: true,
    choices: [{ id: "shot", label: { id: "Ekstra shot", en: "Extra shot" }, delta: 6000, uses: { kopi: 18 } }],
  },
  tambahSusu: {
    id: "tambahSusu",
    label: { id: "Tambahan", en: "Extras" },
    multi: true,
    choices: [{ id: "oat", label: { id: "Ganti susu oat", en: "Swap to oat milk" }, delta: 8000, uses: { oat: 160, susu: -160 } }],
  },
  tambahLauk: {
    id: "tambahLauk",
    label: { id: "Tambahan", en: "Extras" },
    multi: true,
    choices: [
      { id: "telur", label: { id: "Telur ceplok", en: "Fried egg" }, delta: 5000, uses: { telur: 1 } },
      { id: "nasi", label: { id: "Nasi tambah", en: "Extra rice" }, delta: 5000, uses: { nasi: 1 } },
    ],
  },
  tambahTelur: {
    id: "tambahTelur",
    label: { id: "Tambahan", en: "Extras" },
    multi: true,
    choices: [{ id: "telur", label: { id: "Telur ceplok", en: "Fried egg" }, delta: 5000, uses: { telur: 1 } }],
  },
  tambahNasi: {
    id: "tambahNasi",
    label: { id: "Tambahan", en: "Extras" },
    multi: true,
    choices: [{ id: "nasi", label: { id: "Nasi tambah", en: "Extra rice" }, delta: 5000, uses: { nasi: 1 } }],
  },
};

export type MenuItem = {
  id: string;
  name: L;
  desc: L;
  cat: CategoryId;
  price: number;
  /** Bahan yang terpakai untuk satu porsi. */
  recipe: Usage;
  /** Biaya lain per porsi: gelas, es, bumbu, minyak, gas. */
  overhead: number;
  groups: string[];
  /** Pilihan bawaan per grup (yang tidak disebut memakai pilihan pertama). */
  defaults?: Record<string, string>;
  glyph: Glyph;
  tint: string;
  /** Bobot kepopuleran untuk data contoh. */
  pop: number;
  signature?: boolean;
};

const DRINK = 1800;
const MEAL = 3500;
const SNACK = 2200;

export const MENU: MenuItem[] = [
  {
    id: "kopi-susu-teduh", cat: "kopi", price: 22000, overhead: DRINK, glyph: "glass", tint: "#b07a4f", pop: 16, signature: true,
    name: { id: "Kopi Susu Teduh", en: "Teduh Iced Coffee" },
    desc: { id: "Espresso Dampit, susu segar, gula aren", en: "Dampit espresso, fresh milk, palm sugar" },
    recipe: { kopi: 18, susu: 150, aren: 25 }, groups: ["suhu", "gula", "tambahKopi"], defaults: { suhu: "es" },
  },
  {
    id: "americano", cat: "kopi", price: 20000, overhead: DRINK, glyph: "cup", tint: "#6b4a35", pop: 8,
    name: { id: "Americano", en: "Americano" },
    desc: { id: "Dua shot espresso dan air", en: "Double espresso and water" },
    recipe: { kopi: 18 }, groups: ["suhu", "tambahShot"], defaults: { suhu: "es" },
  },
  {
    id: "cafe-latte", cat: "kopi", price: 26000, overhead: DRINK, glyph: "cup", tint: "#c49a6c", pop: 7,
    name: { id: "Caffè Latte", en: "Caffè Latte" },
    desc: { id: "Espresso dengan susu lembut", en: "Espresso with silky milk" },
    recipe: { kopi: 18, susu: 200 }, groups: ["suhu", "gula", "tambahKopi"],
  },
  {
    id: "cappuccino", cat: "kopi", price: 26000, overhead: DRINK, glyph: "cup", tint: "#a8774f", pop: 5,
    name: { id: "Cappuccino", en: "Cappuccino" },
    desc: { id: "Busa susu tebal, disajikan panas", en: "Thick foam, served hot" },
    recipe: { kopi: 18, susu: 160 }, groups: ["tambahKopi"],
  },
  {
    id: "espresso", cat: "kopi", price: 15000, overhead: 900, glyph: "cup", tint: "#3f2a1e", pop: 2,
    name: { id: "Espresso", en: "Espresso" },
    desc: { id: "Satu shot Dampit, pekat dan cokelat", en: "A single shot of Dampit, dark and chocolatey" },
    recipe: { kopi: 18 }, groups: ["tambahShot"],
  },
  {
    id: "kopi-tubruk", cat: "kopi", price: 12000, overhead: 900, glyph: "cup", tint: "#55392a", pop: 5,
    name: { id: "Kopi Tubruk Dampit", en: "Dampit Tubruk Coffee" },
    desc: { id: "Kopi tubruk ala warung, ampasnya ikut", en: "Warung-style unfiltered coffee" },
    recipe: { kopi: 15 }, groups: ["gula"],
  },
  {
    id: "v60", cat: "kopi", price: 28000, overhead: DRINK, glyph: "cup", tint: "#8c5b3c", pop: 3,
    name: { id: "V60 Dampit", en: "Dampit V60" },
    desc: { id: "Seduh manual, rasa buah dan karamel", en: "Pour-over with fruity caramel notes" },
    recipe: { kopi: 15 }, groups: ["suhu"],
  },
  {
    id: "matcha-latte", cat: "nonkopi", price: 28000, overhead: DRINK, glyph: "glass", tint: "#6e9a54", pop: 6,
    name: { id: "Matcha Latte", en: "Matcha Latte" },
    desc: { id: "Matcha Jepang dan susu segar", en: "Japanese matcha and fresh milk" },
    recipe: { matcha: 5, susu: 200 }, groups: ["suhu", "gula", "tambahSusu"], defaults: { suhu: "es" },
  },
  {
    id: "cokelat-teduh", cat: "nonkopi", price: 24000, overhead: DRINK, glyph: "glass", tint: "#7a4b32", pop: 5,
    name: { id: "Cokelat Teduh", en: "Teduh Chocolate" },
    desc: { id: "Cokelat pekat, tidak terlalu manis", en: "Rich chocolate, not too sweet" },
    recipe: { cokelat: 25, susu: 200 }, groups: ["suhu", "gula"], defaults: { suhu: "es" },
  },
  {
    id: "teh-tarik", cat: "nonkopi", price: 15000, overhead: DRINK, glyph: "tea", tint: "#c8894a", pop: 4,
    name: { id: "Teh Tarik", en: "Pulled Milk Tea" },
    desc: { id: "Teh pekat ditarik dengan susu", en: "Strong tea pulled with milk" },
    recipe: { teh: 8, susu: 80 }, groups: ["suhu"],
  },
  {
    id: "es-teh", cat: "nonkopi", price: 8000, overhead: 1200, glyph: "tea", tint: "#b8642a", pop: 12,
    name: { id: "Teh Manis", en: "Sweet Tea" },
    desc: { id: "Teh melati, manisnya pas", en: "Jasmine tea, just sweet enough" },
    recipe: { teh: 5 }, groups: ["suhu", "gula"], defaults: { suhu: "es" },
  },
  {
    id: "wedang-jahe", cat: "nonkopi", price: 12000, overhead: 1200, glyph: "tea", tint: "#c9a227", pop: 3,
    name: { id: "Wedang Jahe", en: "Ginger Brew" },
    desc: { id: "Jahe merah bakar dan gula batu", en: "Roasted red ginger and rock sugar" },
    recipe: { jahe: 40 }, groups: ["gula"],
  },
  {
    id: "jeruk-peras", cat: "nonkopi", price: 12000, overhead: 1200, glyph: "glass", tint: "#e59a2f", pop: 4,
    name: { id: "Jeruk Peras", en: "Fresh Orange" },
    desc: { id: "Jeruk segar diperas saat dipesan", en: "Squeezed to order" },
    recipe: { jeruk: 3 }, groups: ["suhu", "gula"], defaults: { suhu: "es" },
  },
  {
    id: "jus-apel", cat: "nonkopi", price: 18000, overhead: DRINK, glyph: "glass", tint: "#9bb53a", pop: 3,
    name: { id: "Jus Apel Batu", en: "Batu Apple Juice" },
    desc: { id: "Apel Batu segar tanpa tambahan sirup", en: "Fresh Batu apples, no syrup" },
    recipe: { apel: 2 }, groups: ["gula"],
  },
  {
    id: "nasi-goreng", cat: "makanan", price: 25000, overhead: MEAL, glyph: "plate", tint: "#c0612f", pop: 8,
    name: { id: "Nasi Goreng Kampung", en: "Village Fried Rice" },
    desc: { id: "Terasi, cabai rawit, telur, kerupuk", en: "Shrimp paste, chili, egg, crackers" },
    recipe: { nasi: 1, telur: 1 }, groups: ["pedas", "tambahTelur"], defaults: { pedas: "p1" },
  },
  {
    id: "mie-goreng", cat: "makanan", price: 23000, overhead: MEAL, glyph: "plate", tint: "#b4772f", pop: 5,
    name: { id: "Mie Goreng Jawa", en: "Javanese Fried Noodles" },
    desc: { id: "Mie telur, kecap, sawi, ayam suwir", en: "Egg noodles, sweet soy, greens, chicken" },
    recipe: { mie: 1, telur: 1 }, groups: ["pedas", "tambahTelur"], defaults: { pedas: "p1" },
  },
  {
    id: "ayam-geprek", cat: "makanan", price: 24000, overhead: MEAL, glyph: "plate", tint: "#d0472c", pop: 8,
    name: { id: "Nasi Ayam Geprek", en: "Smashed Chicken Rice" },
    desc: { id: "Ayam goreng tepung, sambal bawang", en: "Crispy chicken, garlic chili sambal" },
    recipe: { nasi: 1, ayam: 1 }, groups: ["pedas", "tambahLauk"], defaults: { pedas: "p2" },
  },
  {
    id: "rawon", cat: "makanan", price: 30000, overhead: MEAL, glyph: "bowl", tint: "#4a3328", pop: 5,
    name: { id: "Rawon Daging", en: "Rawon Beef Soup" },
    desc: { id: "Kuah kluwek, tauge, sambal, nasi", en: "Black nut broth, sprouts, sambal, rice" },
    recipe: { nasi: 1, daging: 1 }, groups: ["tambahNasi"], signature: true,
  },
  {
    id: "bakso", cat: "makanan", price: 22000, overhead: MEAL, glyph: "bowl", tint: "#a0683d", pop: 5,
    name: { id: "Bakso Malang", en: "Malang Meatball Soup" },
    desc: { id: "Bakso urat, tahu, siomay, pangsit", en: "Beef balls, tofu, dumplings, crackers" },
    recipe: { bakso: 1, tahu: 1 }, groups: ["pedas"], defaults: { pedas: "p0" },
  },
  {
    id: "nasi-pecel", cat: "makanan", price: 18000, overhead: MEAL, glyph: "plate", tint: "#7f8f3a", pop: 4,
    name: { id: "Nasi Pecel", en: "Pecel Rice" },
    desc: { id: "Sayur rebus, sambal kacang, rempeyek", en: "Greens, peanut sauce, peanut crackers" },
    recipe: { nasi: 1, tahu: 1 }, groups: ["pedas", "tambahTelur"], defaults: { pedas: "p1" },
  },
  {
    id: "pisang-goreng", cat: "camilan", price: 15000, overhead: SNACK, glyph: "snack", tint: "#d9a33a", pop: 6,
    name: { id: "Pisang Goreng Keju", en: "Banana Fritters, Cheese" },
    desc: { id: "Pisang kepok, keju, susu kental", en: "Plantain, cheese, condensed milk" },
    recipe: { pisang: 3 }, groups: [],
  },
  {
    id: "tahu-walik", cat: "camilan", price: 15000, overhead: SNACK, glyph: "snack", tint: "#c2882f", pop: 4,
    name: { id: "Tahu Walik", en: "Inside-out Tofu" },
    desc: { id: "Tahu isi aci, renyah, dengan cocolan petis", en: "Crispy stuffed tofu with petis dip" },
    recipe: { tahu: 4 }, groups: [],
  },
  {
    id: "kentang", cat: "camilan", price: 18000, overhead: SNACK, glyph: "snack", tint: "#e0b23c", pop: 5,
    name: { id: "Kentang Goreng", en: "French Fries" },
    desc: { id: "Bumbu balado atau asin", en: "Balado spice or salted" },
    recipe: { kentang: 150 }, groups: [],
  },
  {
    id: "roti-bakar", cat: "camilan", price: 18000, overhead: SNACK, glyph: "bread", tint: "#b9773e", pop: 4,
    name: { id: "Roti Bakar Cokelat Keju", en: "Toast, Chocolate & Cheese" },
    desc: { id: "Roti bakar mentega, cokelat, keju", en: "Buttered toast, chocolate, cheese" },
    recipe: { roti: 2, cokelat: 10 }, groups: [],
  },
  {
    id: "croissant", cat: "camilan", price: 22000, overhead: 1000, glyph: "bread", tint: "#d49a4a", pop: 5,
    name: { id: "Croissant Mentega", en: "Butter Croissant" },
    desc: { id: "Dipanggang tiap pagi, jumlah terbatas", en: "Baked every morning, limited batch" },
    recipe: { croissant: 1 }, groups: [],
  },
];

export const MENU_BY_ID = Object.fromEntries(MENU.map((m) => [m.id, m])) as Record<string, MenuItem>;

export function stationOf(item: MenuItem): Station {
  return CATEGORIES.find((c) => c.id === item.cat)!.station;
}

export function findChoice(item: MenuItem, choiceId: string): OptionChoice | undefined {
  for (const g of item.groups) {
    const c = OPTION_GROUPS[g].choices.find((x) => x.id === choiceId);
    if (c) return c;
  }
  return undefined;
}

/** Pilihan bawaan untuk item: satu pilihan per grup pilih-satu, tanpa tambahan. */
export function defaultOptions(item: MenuItem): string[] {
  return item.groups
    .map((g) => OPTION_GROUPS[g])
    .filter((g) => !g.multi)
    .map((g) => item.defaults?.[g.id] ?? g.choices[0].id);
}

/** Bahan terpakai untuk satu porsi item dengan pilihan tertentu. */
export function usageOf(item: MenuItem, options: string[]): Usage {
  const out: Usage = { ...item.recipe };
  for (const o of options) {
    const c = findChoice(item, o);
    for (const [k, v] of Object.entries(c?.uses ?? {})) {
      const key = k as keyof Usage;
      out[key] = (out[key] ?? 0) + (v ?? 0);
    }
  }
  return out;
}

/** HPP (harga pokok) satu porsi: bahan + biaya lain. */
export function unitCost(item: MenuItem, options: string[]): number {
  let cost = item.overhead;
  for (const [k, v] of Object.entries(usageOf(item, options))) {
    cost += INGREDIENT_BY_ID[k as keyof typeof INGREDIENT_BY_ID].costPerUnit * (v ?? 0);
  }
  return Math.round(cost);
}
