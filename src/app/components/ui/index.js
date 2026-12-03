"use client";
// Shared building blocks. Minimal on purpose: neutral surfaces, hairline
// borders, near-black primary actions, colour only where it carries meaning.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Join class names, skipping falsy ones: cx("a", cond && "b") */
export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ Button */

const VARIANTS = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20",
  secondary: "bg-surface text-ink border border-line hover:bg-subtle",
  ghost: "text-muted hover:text-ink hover:bg-subtle",
  danger: "bg-surface text-bad border border-line hover:bg-bad-soft",
  "danger-solid": "bg-bad text-white hover:bg-bad/90",
};
const SIZES = {
  sm: "h-8 px-3 text-sm rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm rounded-lg gap-2",
  lg: "h-12 px-5 text-base rounded-xl gap-2",
  icon: "h-9 w-9 rounded-lg",
};

/**
 * <Button>               a <button>
 * <Button href="/x">     a Next.js <Link> that looks like a button
 * <Button loading>       shows a spinner and blocks clicks
 */
export function Button({
  variant = "primary",
  size = "md",
  href,
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}) {
  const classes = cx(
    "inline-flex shrink-0 items-center justify-center font-medium transition-colors select-none whitespace-nowrap",
    "disabled:opacity-40 disabled:pointer-events-none",
    VARIANTS[variant],
    SIZES[size],
    block && "w-full",
    className
  );
  if (href) {
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading} {...rest}>
      {loading && <Spinner className="h-4 w-4" light={variant === "primary" || variant === "danger-solid"} />}
      {children}
    </button>
  );
}

/* -------------------------------------------------------------- Containers */

export function Card({ className, children, as: Tag = "div", ...rest }) {
  return (
    <Tag className={cx("rounded-xl border border-line bg-surface", className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Small grey heading above a block of content. */
export function SectionTitle({ children, action, className }) {
  return (
    <div className={cx("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-sm font-medium text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, back, actions }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-ink print:hidden">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {description && <div className="mt-1 text-sm text-muted">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
    </header>
  );
}

/**
 * Link-based tabs for sibling pages, e.g. the attendance sub-pages.
 * tabs: [{ href, label }]
 */
export function LinkTabs({ tabs }) {
  const pathname = usePathname();
  return (
    <nav className="-mx-4 mb-8 overflow-x-auto border-b border-line px-4 print:hidden" aria-label="Section">
      <ul className="flex gap-6">
        {tabs.map(({ href, label }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "-mb-px block whitespace-nowrap border-b-2 py-2.5 text-sm font-medium transition-colors",
                  active ? "border-brand-600 text-brand-700" : "border-transparent text-muted hover:text-ink"
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ------------------------------------------------------------------- Forms */

const inputBase =
  "w-full h-11 rounded-lg border border-line bg-surface px-3.5 text-[15px] text-ink placeholder:text-faint " +
  "transition-colors focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 " +
  "disabled:bg-subtle disabled:text-muted";

export function Field({ label, hint, optional, children, htmlFor }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
          {label} {optional && <span className="font-normal text-faint">· {optional}</span>}
        </label>
      )}
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...rest }) {
  return <input className={cx(inputBase, className)} {...rest} />;
}

const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%23a8a29e'%3E%3Cpath d='M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z'/%3E%3C/svg%3E\")";

export function Select({ className, children, ...rest }) {
  return (
    <select
      className={cx(inputBase, "appearance-none bg-[length:1.1rem] bg-[right_0.6rem_center] bg-no-repeat pr-9", className)}
      style={{ backgroundImage: CHEVRON }}
      {...rest}
    >
      {children}
    </select>
  );
}

/** Two-to-four way toggle. options: [{ value, label }] */
export function Segmented({ options, value, onChange, className, size = "md" }) {
  return (
    <div role="tablist" className={cx("inline-flex rounded-lg bg-subtle p-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cx(
              "flex-1 rounded-md px-3 font-medium transition-colors whitespace-nowrap",
              size === "sm" ? "h-7 text-xs" : "h-9 text-sm",
              active ? "bg-surface text-brand-700 shadow-sm" : "text-muted hover:text-ink"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Inline message: tone = "info" | "success" | "error" */
export function Notice({ tone = "info", children, className }) {
  if (!children) return null;
  const tones = {
    info: "bg-subtle text-ink",
    success: "bg-good-soft text-good",
    error: "bg-bad-soft text-bad",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cx("rounded-lg px-3.5 py-2.5 text-sm", tones[tone], className)}>
      {children}
    </p>
  );
}

/* ------------------------------------------------------------ Data display */

/**
 * A labelled number, coloured by meaning:
 * "neutral" | "good" (green) | "warn" (amber) | "bad" (red) | "info" (blue)
 * Pass `icon` to get a small tinted icon chip next to the label.
 */
const TONE_TEXT = { neutral: "text-ink", good: "text-good", warn: "text-warn", bad: "text-bad", info: "text-info", brand: "text-brand-700" };
const TONE_CHIP = {
  neutral: "bg-subtle text-muted",
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  info: "bg-info-soft text-info",
  brand: "bg-brand-50 text-brand-600",
};

export function IconChip({ icon: Icon, tone = "neutral", className }) {
  return (
    <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", TONE_CHIP[tone], className)}>
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}

export function Stat({ label, value, tone = "neutral", hint, icon, className }) {
  return (
    <div className={cx("min-w-0", className)}>
      <div className="flex items-center gap-2.5">
        {icon && <IconChip icon={icon} tone={tone} />}
        <p className="truncate text-sm text-muted">{label}</p>
      </div>
      <p className={cx("mt-2 text-2xl font-semibold tracking-tight tabular-nums", TONE_TEXT[tone])}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
    </div>
  );
}

const STATUS_STYLES = {
  present: "bg-good-soft text-good",
  half: "bg-warn-soft text-warn",
  absent: "bg-bad-soft text-bad",
  none: "bg-subtle text-muted",
};

export function StatusPill({ status, children }) {
  const key = String(status || "none").toLowerCase();
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", STATUS_STYLES[key] || STATUS_STYLES.none)}>
      {children}
    </span>
  );
}

/** Thin progress bar, value 0..1 */
export function Progress({ value, tone = "brand", className }) {
  const pct = Math.max(0, Math.min(1, value || 0)) * 100;
  const fill = { brand: "bg-brand-500", good: "bg-good", warn: "bg-amber-400", bad: "bg-bad" }[tone] || "bg-brand-500";
  return (
    <div className={cx("h-1.5 overflow-hidden rounded-full bg-subtle", className)} aria-hidden>
      <div className={cx("h-full rounded-full transition-all", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

// Soft pastel pairs for avatars; each name always gets the same one.
const AVATAR_COLORS = [
  "bg-emerald-50 text-emerald-700",
  "bg-sky-50 text-sky-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
  "bg-violet-50 text-violet-700",
  "bg-teal-50 text-teal-700",
  "bg-orange-50 text-orange-700",
  "bg-indigo-50 text-indigo-700",
];

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Round initials badge, tinted per name. */
export function Avatar({ first, last, className }) {
  const color = AVATAR_COLORS[hashString(`${first || ""} ${last || ""}`) % AVATAR_COLORS.length];
  return (
    <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold", color, className)}>
      {(first?.[0] || "").toUpperCase()}
      {(last?.[0] || "").toUpperCase()}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-14 text-center">
      {Icon && <Icon className="mb-3 h-7 w-7 text-faint" aria-hidden />}
      <p className="font-medium text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Rows inside one bordered card, separated by hairlines. */
export function List({ children, className }) {
  return <Card as="ul" className={cx("divide-y divide-line overflow-hidden", className)}>{children}</Card>;
}

export function ListItem({ children, className, ...rest }) {
  return <li className={cx("px-4 py-3", className)} {...rest}>{children}</li>;
}

/**
 * Small "⋯" menu for row actions.
 * items: [{ label, onClick, danger }]
 */
export function RowMenu({ items, label = "Actions" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="grid h-8 w-8 place-items-center rounded-lg text-faint hover:bg-subtle hover:text-ink"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
          <circle cx="4" cy="10" r="1.6" /><circle cx="10" cy="10" r="1.6" /><circle cx="16" cy="10" r="1.6" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-40 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg">
          {items.map((it) => (
            <button
              key={it.label}
              role="menuitem"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                it.onClick();
              }}
              className={cx("block w-full px-3 py-2 text-left text-sm hover:bg-subtle", it.danger ? "text-bad" : "text-ink")}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------- Loading states */

export function Spinner({ className = "h-5 w-5", light = false }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cx(
        "inline-block animate-spin rounded-full border-2",
        light ? "border-white/30 border-t-white" : "border-brand-100 border-t-brand-600",
        className
      )}
    />
  );
}

export function Loading({ label }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
      <Spinner />
      {label && <span>{label}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------- Modal */

/** Dialog (bottom sheet on phones). Closes on Escape or backdrop tap. */
export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center print:hidden">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        className="relative z-10 flex max-h-[88vh] w-full flex-col rounded-t-2xl bg-surface shadow-xl sm:max-w-md sm:rounded-2xl"
      >
        {title && (
          <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-5">
            <h2 className="font-semibold text-ink">{title}</h2>
            {onClose && (
              <button onClick={onClose} className="-m-1.5 rounded-md p-1.5 text-faint hover:bg-subtle hover:text-ink" aria-label="Close">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
                  <path d="M5.3 5.3a1 1 0 0 1 1.4 0L10 8.6l3.3-3.3a1 1 0 1 1 1.4 1.4L11.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L8.6 10 5.3 6.7a1 1 0 0 1 0-1.4z" />
                </svg>
              </button>
            )}
          </div>
        )}
        <div className="overflow-y-auto px-5 py-3">{children}</div>
        {footer && <div className="flex gap-2 px-5 pb-5 pt-2">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel, onConfirm, onCancel, danger, loading }) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="secondary" block onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger-solid" : "primary"} block onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-muted">{children}</div>
    </Modal>
  );
}
