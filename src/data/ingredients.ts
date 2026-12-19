import type { L } from "../lib/i18n-types";

export type IngredientId =
  | "kopi"
  | "susu"
  | "oat"
  | "aren"
  | "matcha"
  | "cokelat"
  | "teh"
  | "jahe"
  | "jeruk"
  | "apel"
  | "nasi"
  | "ayam"
  | "mie"
  | "daging"
  | "bakso"
  | "telur"
  | "pisang"
  | "kentang"
  | "roti"
  | "croissant"
  | "tahu";

export type Ingredient = {
  id: IngredientId;
  name: L;
  /** Satuan stok: gram, mililiter, atau buah/porsi. */
  unit: "g" | "ml" | "pcs" | "porsi";
  /** Harga beli per satuan, dalam rupiah. */
  costPerUnit: number;
  /** Stok di awal hari setelah kiriman pemasok pagi. */
  morningStock: number;
  /** Di bawah angka ini stok dianggap menipis. */
  lowAt: number;
};

export const INGREDIENTS: Ingredient[] = [
  { id: "kopi", name: { id: "Biji kopi Dampit", en: "Dampit coffee beans" }, unit: "g", costPerUnit: 230, morningStock: 5000, lowAt: 1200 },
  { id: "susu", name: { id: "Susu segar", en: "Fresh milk" }, unit: "ml", costPerUnit: 22, morningStock: 26000, lowAt: 5000 },
  { id: "oat", name: { id: "Susu oat", en: "Oat milk" }, unit: "ml", costPerUnit: 48, morningStock: 2000, lowAt: 600 },
  { id: "aren", name: { id: "Gula aren cair", en: "Palm sugar syrup" }, unit: "ml", costPerUnit: 40, morningStock: 1800, lowAt: 500 },
  { id: "matcha", name: { id: "Bubuk matcha", en: "Matcha powder" }, unit: "g", costPerUnit: 950, morningStock: 260, lowAt: 80 },
  { id: "cokelat", name: { id: "Cokelat bubuk", en: "Cocoa powder" }, unit: "g", costPerUnit: 190, morningStock: 900, lowAt: 250 },
  { id: "teh", name: { id: "Daun teh", en: "Tea leaves" }, unit: "g", costPerUnit: 120, morningStock: 700, lowAt: 200 },
  { id: "jahe", name: { id: "Jahe merah", en: "Red ginger" }, unit: "g", costPerUnit: 45, morningStock: 1200, lowAt: 300 },
  { id: "jeruk", name: { id: "Jeruk peras", en: "Juicing oranges" }, unit: "pcs", costPerUnit: 1800, morningStock: 90, lowAt: 15 },
  { id: "apel", name: { id: "Apel Batu", en: "Batu apples" }, unit: "pcs", costPerUnit: 3500, morningStock: 40, lowAt: 10 },
  { id: "nasi", name: { id: "Nasi", en: "Steamed rice" }, unit: "porsi", costPerUnit: 2500, morningStock: 150, lowAt: 25 },
  { id: "ayam", name: { id: "Ayam ungkep", en: "Marinated chicken" }, unit: "porsi", costPerUnit: 9500, morningStock: 48, lowAt: 8 },
  { id: "mie", name: { id: "Mie telur", en: "Egg noodles" }, unit: "porsi", costPerUnit: 3000, morningStock: 40, lowAt: 8 },
  { id: "daging", name: { id: "Daging rawon", en: "Rawon beef" }, unit: "porsi", costPerUnit: 14500, morningStock: 30, lowAt: 6 },
  { id: "bakso", name: { id: "Bakso urat", en: "Beef meatballs" }, unit: "porsi", costPerUnit: 8500, morningStock: 34, lowAt: 6 },
  { id: "telur", name: { id: "Telur ayam", en: "Eggs" }, unit: "pcs", costPerUnit: 2200, morningStock: 110, lowAt: 15 },
  { id: "pisang", name: { id: "Pisang kepok", en: "Plantains" }, unit: "pcs", costPerUnit: 1500, morningStock: 75, lowAt: 12 },
  { id: "kentang", name: { id: "Kentang beku", en: "Frozen fries" }, unit: "g", costPerUnit: 42, morningStock: 4500, lowAt: 1000 },
  { id: "roti", name: { id: "Roti tawar", en: "Sliced bread" }, unit: "pcs", costPerUnit: 850, morningStock: 50, lowAt: 12 },
  { id: "croissant", name: { id: "Croissant mentega", en: "Butter croissants" }, unit: "pcs", costPerUnit: 9500, morningStock: 16, lowAt: 6 },
  { id: "tahu", name: { id: "Tahu", en: "Tofu" }, unit: "pcs", costPerUnit: 1200, morningStock: 130, lowAt: 20 },
];

export const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i])) as Record<IngredientId, Ingredient>;

export type Usage = Partial<Record<IngredientId, number>>;
