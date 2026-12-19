import { createContext, useContext } from "react";
import type { Lang, Text } from "../lib/i18n";
import type { usePos } from "../lib/store";

export type Ctx = {
  t: Text;
  lang: Lang;
  now: number;
  pos: ReturnType<typeof usePos>;
  today: string;
  toast: (msg: string) => void;
};

export const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("AppCtx belum tersedia");
  return c;
}
