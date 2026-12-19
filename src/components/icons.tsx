import type { Glyph } from "../data/menu";

type P = { size?: number; className?: string };

const base = (size = 20) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const Icon = {
  search: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  ),
  register: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="3" y="11" width="18" height="9" rx="2" />
      <path d="M6 11V5h9v6M9 8h3M7 15h2M11 15h2M15 15h2" />
    </svg>
  ),
  orders: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M7 3h10l2 3v14l-2-1-2 1-2-1-2 1-2-1-2 1-2-1V6z" />
      <path d="M9 9h6M9 13h6" />
    </svg>
  ),
  reports: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg>
  ),
  stock: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
    </svg>
  ),
  settings: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  ),
  sun: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  moon: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  ),
  x: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  plus: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  minus: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M5 12h14" />
    </svg>
  ),
  trash: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
    </svg>
  ),
  printer: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="7" />
    </svg>
  ),
  chat: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z" />
    </svg>
  ),
  check: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  ),
  cash: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  ),
  qr: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" />
    </svg>
  ),
  card: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20M6 15h4" />
    </svg>
  ),
  bike: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="5.5" cy="17" r="3" />
      <circle cx="18.5" cy="17" r="3" />
      <path d="M8.5 17h6l3-6h-4l-2-4H9M14.5 11 12 17" />
    </svg>
  ),
  bag: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M5 8h14l-1 13H6z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </svg>
  ),
  table: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M3 9h18M5 9v11M19 9v11M8 9l1-4h6l1 4" />
    </svg>
  ),
  clock: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  wifi: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 19.5h.01" />
    </svg>
  ),
  wifiOff: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="m2 2 20 20M8.5 16a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4.2-2.4M16.7 10.6A10 10 0 0 1 19 12.5M2 9a15 15 0 0 1 4.4-2.8M10.7 5.1A15 15 0 0 1 22 9M12 19.5h.01" />
    </svg>
  ),
  send: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  ),
  copy: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  ),
  lock: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  ),
  spark: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
    </svg>
  ),
  back: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M15 18 9 12l6-6" />
    </svg>
  ),
  note: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
    </svg>
  ),
  tag: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M3 12V3h9l9 9-9 9z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </svg>
  ),
};

/** Gambar menu: ikon garis sederhana di atas warna khas tiap menu. */
export function MenuGlyph({ glyph, size = 40 }: { glyph: Glyph; size?: number }) {
  const s = { width: size, height: size, viewBox: "0 0 48 48", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (glyph) {
    case "cup":
      return (
        <svg {...s}>
          <path d="M10 20h24v8a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10z" />
          <path d="M34 23h3a4 4 0 0 1 0 8h-3.5M8 42h28" />
          <path d="M18 8c-2 2.5 2 4.5 0 7M25 8c-2 2.5 2 4.5 0 7" />
        </svg>
      );
    case "glass":
      return (
        <svg {...s}>
          <path d="M13 12h22l-3 30H16z" />
          <path d="M14 22h20M28 5l-4 7" />
          <rect x="18" y="26" width="5" height="5" rx="1" />
          <rect x="25" y="30" width="5" height="5" rx="1" />
        </svg>
      );
    case "tea":
      return (
        <svg {...s}>
          <path d="M9 18h26v6a13 13 0 0 1-26 0z" />
          <path d="M35 21h2a4 4 0 0 1 0 8h-3M22 6v12M22 6l6 4" />
          <path d="M14 41h16" />
        </svg>
      );
    case "bowl":
      return (
        <svg {...s}>
          <path d="M6 22h36a18 18 0 0 1-36 0z" />
          <path d="M16 8c-2 2.5 2 5 0 8M24 6c-2 2.5 2 5 0 8M32 8c-2 2.5 2 5 0 8" />
        </svg>
      );
    case "plate":
      return (
        <svg {...s}>
          <ellipse cx="24" cy="30" rx="19" ry="9" />
          <path d="M13 29c2-6 6-9 11-9s9 3 11 9" />
          <path d="M20 14c-1.5 2 1.5 3.5 0 5.5M28 14c-1.5 2 1.5 3.5 0 5.5" />
        </svg>
      );
    case "snack":
      return (
        <svg {...s}>
          <path d="M10 33c6-14 22-20 30-16-3 13-18 22-30 16z" />
          <path d="M16 30c6-2 12-6 16-11M8 40h32" />
        </svg>
      );
    case "bread":
      return (
        <svg {...s}>
          <path d="M8 26c0-8 7-14 16-14s16 6 16 14c0 3-2 4-4 4v8H12v-8c-2 0-4-1-4-4z" />
          <path d="M18 20l2 5M24 18v6M30 20l-2 5" />
        </svg>
      );
  }
}

/** Logo Ketuk: lingkaran ketukan jari. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--brand)" />
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="var(--brand-ink)" strokeWidth="1.6" opacity=".45" />
      <circle cx="16" cy="16" r="5.2" fill="var(--brand-ink)" />
    </svg>
  );
}
