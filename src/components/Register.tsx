import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, MENU, MENU_BY_ID, OPTION_GROUPS, defaultOptions, type CategoryId, type MenuItem } from "../data/menu";
import { HAPPY_HOUR, isHappyHour, promoEligibility, unitPrice, type Line, type OrderType, type PromoId } from "../lib/cart";
import { optionSummary } from "../lib/messages";
import { pct, rp } from "../lib/money";
import { linesUsage, portionsLeft, remaining, type StockLevels } from "../lib/stock";
import { clock, CLOSE_HOUR, hourOf, minutesBetween, OPEN_HOUR, wibTime } from "../lib/time";
import { Checkout } from "./Checkout";
import { useApp } from "./ctx";
import { Icon, MenuGlyph } from "./icons";
import { ConfirmButton, Modal, Segmented, Stepper, vibrate } from "./ui";

type Sheet = { mode: "add"; itemId: string } | { mode: "edit"; line: Line };

export function Register() {
  const { t, lang, now, pos } = useApp();
  const { state, dispatch, stock, totals } = pos;
  const [cat, setCat] = useState<CategoryId | "all">("all");
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  // Stok yang tersisa setelah dikurangi isi keranjang (belum dibayar tapi sudah "dipesan").
  const available = useMemo(() => remaining(stock, linesUsage(state.cart.lines)), [stock, state.cart.lines]);

  const hour = hourOf(now);
  const happy = isHappyHour(hour);
  const outside = hour < OPEN_HOUR || hour >= CLOSE_HOUR;

  const items = useMemo(() => {
    const query = q.trim().toLowerCase();
    return MENU.filter((m) => (cat === "all" || m.cat === cat) && (!query || m.name.id.toLowerCase().includes(query) || m.name.en.toLowerCase().includes(query)));
  }, [cat, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.body.classList.contains("modal-open")) return;
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, select");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Enter" && !typing && state.cart.lines.length > 0 && !(e.target as HTMLElement)?.closest?.("button, a")) {
        e.preventDefault();
        setCheckout(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.cart.lines.length]);

  const tap = (item: MenuItem) => {
    if (portionsLeft(item, available, defaultOptions(item)) <= 0) return;
    if (item.groups.length > 0) {
      setSheet({ mode: "add", itemId: item.id });
      return;
    }
    dispatch({ type: "add", itemId: item.id });
    vibrate();
    setBump((b) => b + 1);
  };

  const needsTable = state.cart.type === "dinein" && !state.cart.table;
  const closedAt = state.day.closing?.closedAt;

  return (
    <div className={`register${cartOpen ? " cart-open" : ""}`}>
      <section className="catalog" aria-label={t.tabs.register}>
        <div className="catalog-top">
          <label className="search">
            <Icon.search size={18} />
            <input
              ref={searchRef}
              type="search"
              placeholder={t.search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label={t.search}
            />
            <kbd className="kbd-hint" title={t.searchHint}>/</kbd>
          </label>
          <nav className="cats" aria-label={t.all}>
            {[{ id: "all" as const, name: { id: t.all, en: t.all } }, ...CATEGORIES].map((c) => (
              <button key={c.id} className={cat === c.id ? "on" : ""} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
                {c.name[lang]}
              </button>
            ))}
          </nav>
        </div>

        {closedAt ? (
          <div className="banner banner-closed">
            <Icon.lock size={18} />
            <span>{t.closedBanner(clock(closedAt, lang))}</span>
            <button className="btn btn-sm" onClick={() => dispatch({ type: "reopen" })}>
              {t.reopen}
            </button>
          </div>
        ) : outside ? (
          <div className="banner">
            <Icon.clock size={18} />
            <span>{t.afterHours}</span>
          </div>
        ) : happy ? (
          <div className="banner banner-happy">
            <Icon.spark size={18} />
            <span>{t.happyHourOn(clock(wibTime("2026-01-01", HAPPY_HOUR.to), lang))}</span>
          </div>
        ) : hour < HAPPY_HOUR.from ? (
          <div className="banner banner-soft">
            <Icon.tag size={18} />
            <span>{t.happyHourSoon(clock(wibTime("2026-01-01", HAPPY_HOUR.from), lang))}</span>
          </div>
        ) : null}

        {items.length === 0 ? (
          <p className="empty">{t.noResults(q)}</p>
        ) : (
          <div className="grid">
            {items.map((item) => {
              const left = portionsLeft(item, available, defaultOptions(item));
              const inCart = state.cart.lines.filter((l) => l.itemId === item.id).reduce((s, l) => s + l.qty, 0);
              const price = unitPrice(item, [], state.cart.type, state.settings);
              const hh = happy && item.cat === "kopi" && state.cart.type !== "ojol";
              return (
                <button
                  key={item.id}
                  className={`tile${left <= 0 ? " out" : ""}${inCart ? " has" : ""}`}
                  style={{ "--tint": item.tint } as React.CSSProperties}
                  onClick={() => tap(item)}
                  disabled={left <= 0}
                  aria-label={`${item.name[lang]}, ${rp(price, lang)}${left <= 0 ? `, ${t.soldOut}` : ""}${inCart ? `, ${inCart}` : ""}`}
                >
                  <span className="tile-art">
                    <MenuGlyph glyph={item.glyph} size={34} />
                  </span>
                  <span className="tile-name">{item.name[lang]}</span>
                  <span className="tile-price">
                    {hh ? (
                      <>
                        <s>{rp(price, lang)}</s> {rp(price * (1 - HAPPY_HOUR.rate), lang)}
                      </>
                    ) : (
                      rp(price, lang)
                    )}
                  </span>
                  {left <= 0 ? (
                    <span className="tile-badge out">{t.soldOut}</span>
                  ) : left <= 5 ? (
                    <span className="tile-badge low">{t.left(left)}</span>
                  ) : item.signature ? (
                    <span className="tile-badge sig">{t.signature}</span>
                  ) : null}
                  {inCart > 0 && (
                    <span className="tile-count" aria-hidden="true">
                      {inCart}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <CartPanel
        onEdit={(line) => setSheet({ mode: "edit", line })}
        onPay={() => setCheckout(true)}
        onCloseMobile={() => setCartOpen(false)}
        available={available}
        needsTable={needsTable}
      />

      {state.cart.lines.length > 0 && !cartOpen && (
        <button key={bump} className="cart-bar" onClick={() => setCartOpen(true)}>
          <span className="cart-bar-count">{totals.items}</span>
          <span>{t.viewOrder}</span>
          <strong>{rp(totals.total, lang)}</strong>
        </button>
      )}

      {sheet && (
        <ItemSheet
          sheet={sheet}
          type={state.cart.type}
          available={available}
          onClose={() => setSheet(null)}
          onDone={() => {
            setSheet(null);
            setBump((b) => b + 1);
          }}
        />
      )}
      {checkout && (
        <Checkout
          onClose={() => setCheckout(false)}
          onDone={() => {
            setCheckout(false);
            setCartOpen(false);
          }}
        />
      )}
    </div>
  );
}

function CartPanel({
  onEdit,
  onPay,
  onCloseMobile,
  available,
  needsTable,
}: {
  onEdit: (l: Line) => void;
  onPay: () => void;
  onCloseMobile: () => void;
  available: StockLevels;
  needsTable: boolean;
}) {
  const { t, lang, now, pos } = useApp();
  const { state, dispatch, totals } = pos;
  const { cart, settings, day } = state;
  const [billsOpen, setBillsOpen] = useState(false);
  const hour = hourOf(now);
  const label = cart.billId
    ? t.billFor(cart.table ? t.tableN(cart.table) : cart.customer || t.newOrder)
    : t.newOrder;

  const typeIcon: Record<OrderType, React.ReactNode> = {
    dinein: <Icon.table size={16} />,
    takeaway: <Icon.bag size={16} />,
    ojol: <Icon.bike size={16} />,
  };
  const otherBills = day.openBills.filter((b) => b.id !== cart.billId);

  return (
    <aside className="cart" aria-label={label}>
      <div className="cart-head">
        <button className="icon-btn cart-back" onClick={onCloseMobile} aria-label={t.back}>
          <Icon.back />
        </button>
        <h2>{label}</h2>
        <div className="bills-wrap">
          <button className={`chip${otherBills.length ? " chip-accent" : ""}`} onClick={() => setBillsOpen((v) => !v)} aria-expanded={billsOpen}>
            {t.openBills} <b>{otherBills.length}</b>
          </button>
          {billsOpen && (
            <div className="bills-pop" role="menu">
              {otherBills.length === 0 && <p className="muted">{t.openBillsNone}</p>}
              {otherBills.map((b) => {
                const n = b.lines.reduce((s, l) => s + l.qty, 0);
                return (
                  <button
                    key={b.id}
                    role="menuitem"
                    onClick={() => {
                      dispatch({ type: "openBill", id: b.id });
                      setBillsOpen(false);
                    }}
                  >
                    <strong>{b.table ? t.tableN(b.table) : b.customer ?? t.orderTypes[b.type]}</strong>
                    <span className="muted">
                      {t.items(n)} · {t.since(minutesBetween(b.createdAt, now))}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Segmented
        label={t.orderTypes.dinein}
        value={cart.type}
        onChange={(v) => dispatch({ type: "orderType", value: v })}
        options={(["dinein", "takeaway", "ojol"] as const).map((v) => ({ value: v, label: t.orderTypes[v], icon: typeIcon[v] }))}
      />

      <div className="cart-meta">
        {cart.type === "dinein" && (
          <label className="field field-table">
            <span>{t.table}</span>
            <select
              value={cart.table ?? ""}
              onChange={(e) => dispatch({ type: "table", value: e.target.value ? Number(e.target.value) : undefined })}
              className={needsTable && cart.lines.length ? "need" : ""}
            >
              <option value="">{t.noTable}</option>
              {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => {
                const busy = day.openBills.some((b) => b.table === n && b.id !== cart.billId);
                return (
                  <option key={n} value={n}>
                    {t.tableN(n)}
                    {busy ? " •" : ""}
                  </option>
                );
              })}
            </select>
          </label>
        )}
        <label className="field">
          <span>{t.customer}</span>
          <input value={cart.customer} placeholder={t.customerPh} onChange={(e) => dispatch({ type: "customer", value: e.target.value })} maxLength={24} />
        </label>
      </div>
      {cart.type === "ojol" && <p className="hint">{t.ojolNote}</p>}

      <div className="lines" aria-live="polite">
        {cart.lines.length === 0 ? (
          <div className="cart-empty">
            <Icon.register size={36} />
            <p>{t.emptyCart}</p>
            <small>{t.emptyCartHint}</small>
          </div>
        ) : (
          <ul>
            {cart.lines.map((l) => {
              const item = MENU_BY_ID[l.itemId];
              const opt = optionSummary(l.itemId, l.options, lang);
              const price = unitPrice(item, l.options, cart.type, settings) * l.qty;
              const canMore = portionsLeft(item, available, l.options) > 0;
              return (
                <li key={l.key} className="line">
                  <button className="line-main" onClick={() => onEdit(l)} aria-label={`${t.edit} ${item.name[lang]}`}>
                    <span className="line-dot" style={{ background: item.tint }} />
                    <span className="line-text">
                      <span className="line-name">{item.name[lang]}</span>
                      {opt && <span className="line-opt">{opt}</span>}
                      {l.note && (
                        <span className="line-note">
                          <Icon.note size={12} /> {l.note}
                        </span>
                      )}
                    </span>
                    <span className="line-price">{rp(price, lang)}</span>
                  </button>
                  <Stepper
                    value={l.qty}
                    onChange={(v) => {
                      if (v > l.qty && !canMore) return;
                      dispatch({ type: "qty", key: l.key, qty: v });
                      vibrate();
                    }}
                    labels={{ dec: `${t.decrease} ${item.name[lang]}`, inc: `${t.increase} ${item.name[lang]}` }}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {cart.lines.length > 0 && (
        <>
          {cart.type !== "ojol" && (
            <div className="promos" role="group" aria-label={t.promos}>
              {(["pelajar", "voucher"] as PromoId[]).map((p) => {
                const ok = promoEligibility(p, cart.lines, { type: cart.type, hour, settings });
                const on = cart.promos.includes(p) && ok.ok;
                return (
                  <button
                    key={p}
                    className={`chip${on ? " on" : ""}`}
                    aria-pressed={on}
                    disabled={!ok.ok}
                    title={!ok.ok ? t.promoWhy[ok.reason] : undefined}
                    onClick={() => dispatch({ type: "promo", id: p })}
                  >
                    <Icon.tag size={14} /> {t.promoNames[p]}
                    {!ok.ok && <small> · {t.promoWhy[ok.reason]}</small>}
                  </button>
                );
              })}
            </div>
          )}
          <dl className="sums">
            <div>
              <dt>{t.subtotal}</dt>
              <dd>{rp(totals.subtotal, lang)}</dd>
            </div>
            {totals.discounts.map((d) => (
              <div key={d.id} className="disc">
                <dt>{t.promoNames[d.id]}</dt>
                <dd>-{rp(d.amount, lang)}</dd>
              </div>
            ))}
            {totals.service > 0 && (
              <div>
                <dt>{t.service(pct(settings.serviceRate, lang))}</dt>
                <dd>{rp(totals.service, lang)}</dd>
              </div>
            )}
            {totals.tax > 0 && (
              <div>
                <dt>{t.tax(pct(settings.taxRate, lang))}</dt>
                <dd>{rp(totals.tax, lang)}</dd>
              </div>
            )}
            {totals.rounding !== 0 && (
              <div className="muted">
                <dt>{t.rounding}</dt>
                <dd>{rp(totals.rounding, lang)}</dd>
              </div>
            )}
          </dl>
        </>
      )}

      <div className="cart-actions">
        {cart.lines.length > 0 && (
          <div className="cart-secondary">
            <ConfirmButton confirmLabel={t.clearConfirm} onConfirm={() => dispatch({ type: "clearCart" })}>
              <Icon.trash size={16} /> {t.clear}
            </ConfirmButton>
            <button className="btn btn-ghost" onClick={() => dispatch({ type: "saveBill", now: Date.now() })}>
              {t.saveBill}
            </button>
          </div>
        )}
        {needsTable && cart.lines.length > 0 && <p className="hint warn">{t.needTable}</p>}
        <button className="btn btn-pay" disabled={cart.lines.length === 0 || needsTable} onClick={onPay}>
          <span>
            {t.pay} · {t.items(totals.items)}
          </span>
          <strong>{rp(totals.total, lang)}</strong>
        </button>
      </div>
    </aside>
  );
}

function ItemSheet({
  sheet,
  type,
  available,
  onClose,
  onDone,
}: {
  sheet: Sheet;
  type: OrderType;
  available: StockLevels;
  onClose: () => void;
  onDone: () => void;
}) {
  const { t, lang, pos } = useApp();
  const { dispatch, state } = pos;
  const itemId = sheet.mode === "add" ? sheet.itemId : sheet.line.itemId;
  const item = MENU_BY_ID[itemId];
  const [options, setOptions] = useState<string[]>(sheet.mode === "add" ? defaultOptions(item) : sheet.line.options);
  const [qty, setQtyState] = useState(sheet.mode === "add" ? 1 : sheet.line.qty);
  const [note, setNote] = useState(sheet.mode === "add" ? "" : (sheet.line.note ?? ""));

  // Saat mengubah baris, porsi yang sudah ada di keranjang dikembalikan dulu ke stok.
  const pool = useMemo(() => {
    if (sheet.mode === "add") return available;
    const back = linesUsage([sheet.line]);
    const out = { ...available };
    for (const [k, v] of Object.entries(back)) out[k as keyof StockLevels] += v ?? 0;
    return out;
  }, [sheet, available]);
  const maxQty = portionsLeft(item, pool, options);
  const price = unitPrice(item, options, type, state.settings);

  const choose = (groupId: string, choiceId: string) => {
    const g = OPTION_GROUPS[groupId];
    setOptions((prev) => {
      const ids = new Set(g.choices.map((c) => c.id));
      if (g.multi) return prev.includes(choiceId) ? prev.filter((o) => o !== choiceId) : [...prev, choiceId];
      return [...prev.filter((o) => !ids.has(o)), choiceId];
    });
  };

  const submit = () => {
    if (qty > maxQty) return;
    if (sheet.mode === "add") dispatch({ type: "add", itemId, options, qty, note });
    else dispatch({ type: "editLine", key: sheet.line.key, options, note, qty });
    vibrate();
    onDone();
  };

  return (
    <Modal onClose={onClose} className="sheet" labelledBy="sheet-title" title={<span id="sheet-title">{item.name[lang]}</span>}>
      <div className="sheet-hero" style={{ "--tint": item.tint } as React.CSSProperties}>
        <span className="tile-art big">
          <MenuGlyph glyph={item.glyph} size={44} />
        </span>
        <div>
          <p>{item.desc[lang]}</p>
          <strong>{rp(unitPrice(item, [], type, state.settings), lang)}</strong>
        </div>
      </div>
      {item.groups.map((gid) => {
        const g = OPTION_GROUPS[gid];
        return (
          <fieldset key={gid} className="opt-group">
            <legend>{g.label[lang]}</legend>
            <div className="opt-row">
              {g.choices.map((c) => {
                const on = options.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`opt${on ? " on" : ""}`}
                    role={g.multi ? "checkbox" : "radio"}
                    aria-checked={on}
                    onClick={() => choose(gid, c.id)}
                  >
                    {c.label[lang]}
                    {c.delta > 0 && <small>+{rp(c.delta, lang)}</small>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <label className="field">
        <span>{t.note}</span>
        <input value={note} placeholder={t.notePh} onChange={(e) => setNote(e.target.value)} maxLength={60} />
      </label>
      {maxQty <= 5 && <p className={`hint${maxQty < qty ? " warn" : ""}`}>{maxQty <= 0 ? t.outOfStock : t.stockWarn(maxQty)}</p>}
      <div className="sheet-foot">
        <Stepper value={qty} min={1} onChange={(v) => setQtyState(Math.min(Math.max(1, v), Math.max(1, maxQty)))} labels={{ dec: t.decrease, inc: t.increase }} />
        {sheet.mode === "edit" && (
          <button
            className="btn btn-ghost danger"
            onClick={() => {
              dispatch({ type: "qty", key: sheet.line.key, qty: 0 });
              onDone();
            }}
          >
            <Icon.trash size={16} />
            <span className="sr-sm">{t.remove}</span>
          </button>
        )}
        <button className="btn btn-primary grow" onClick={submit} disabled={qty > maxQty} data-autofocus>
          {sheet.mode === "add" ? t.addToOrder : t.saveChanges} · {rp(price * qty, lang)}
        </button>
      </div>
    </Modal>
  );
}
