"use client";
// Narrow, centered column used by login, register and the password pages.

export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto max-w-sm py-6 sm:py-14">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
      {footer && <div className="mt-8 space-y-2 border-t border-line pt-6 text-sm text-muted">{footer}</div>}
    </div>
  );
}
