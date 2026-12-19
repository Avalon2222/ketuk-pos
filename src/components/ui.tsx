import { useEffect, useRef, useState, type ReactNode } from "react";

const useStateSafe = useState;
import { Icon } from "./icons";

/** Jendela dialog yang bisa ditutup dengan Esc atau ketuk latar. Di HP tampil sebagai lembar bawah. */
export function Modal({
  title,
  onClose,
  children,
  wide,
  footer,
  className,
  labelledBy,
}: {
  title?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>("button, input, select, textarea");
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll<HTMLElement>("button:not([disabled]), input, select, textarea, a[href]")];
        if (!items.length) return;
        const a = items[0];
        const b = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
      prev?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        className={`modal${wide ? " wide" : ""}${className ? ` ${className}` : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={typeof title === "string" && !labelledBy ? title : undefined}
      >
        {title !== undefined && (
          <div className="modal-head">
            <h2 id={labelledBy}>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon.x />
            </button>
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  size,
}: {
  value: T;
  options: { value: T; label: ReactNode; icon?: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  size?: "sm";
}) {
  return (
    <div className={`seg${size ? ` seg-${size}` : ""}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? "on" : ""}
          onClick={() => onChange(o.value)}
        >
          {o.icon}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, labels }: { value: number; onChange: (v: number) => void; min?: number; labels: { dec: string; inc: string } }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(min, value - 1))} aria-label={labels.dec}>
        {value <= 1 && min === 0 ? <Icon.trash size={16} /> : <Icon.minus size={16} />}
      </button>
      <output aria-live="polite">{value}</output>
      <button onClick={() => onChange(value + 1)} aria-label={labels.inc}>
        <Icon.plus size={16} />
      </button>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

export function vibrate(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* tidak didukung */
  }
}

/** Tombol dengan konfirmasi dua kali ketuk (tanpa dialog bawaan browser). */
export function ConfirmButton({
  children,
  confirmLabel,
  onConfirm,
  className = "btn btn-ghost",
}: {
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  className?: string;
}) {
  const [armed, setArmed] = useStateSafe(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(id);
  }, [armed, setArmed]);
  return (
    <button
      className={`${className}${armed ? " armed" : ""}`}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}

/** Cetak satu elemen saja (struk atau laporan) lewat dialog cetak browser. */
export function printElement(el: HTMLElement | null, mode: "receipt" | "report") {
  if (!el) return;
  el.classList.add("printing");
  document.body.classList.add("print-mode", `print-${mode}`);
  const done = () => {
    el.classList.remove("printing");
    document.body.classList.remove("print-mode", `print-${mode}`);
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
  setTimeout(done, 1000);
}
