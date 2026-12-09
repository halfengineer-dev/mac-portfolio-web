import React from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";

export function AdminCard({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[16px] border border-[var(--os-separator)] bg-[var(--surface-primary)] shadow-[0_6px_24px_rgba(10,14,28,0.06)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.32)] overflow-hidden ${className}`}
    >
      {(title || actions) && (
        <div className="px-5 py-3.5 border-b border-[var(--os-separator)] flex flex-wrap items-center justify-between gap-3 bg-black/[0.015] dark:bg-white/[0.02]">
          <div className="min-w-0">
            {title && <h3 className="text-[14px] font-semibold tracking-tight">{title}</h3>}
            {subtitle && <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function FieldLabel({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-primary)]">
          {label}
          {required && <span className="text-[#ff3b30] ml-0.5">*</span>}
        </span>
        {hint && <span className="text-[11px] text-[var(--text-tertiary)]">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full px-3 py-2 rounded-[10px] text-[13px] bg-black/[0.04] dark:bg-white/[0.06] border border-[var(--os-separator)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-all";

export const primaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[12.5px] font-semibold shadow-xs disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer";

export const secondaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] bg-black/[0.055] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] border border-[var(--os-separator)] text-[var(--text-primary)] text-[12.5px] font-medium disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer";

export const dangerBtnClass =
  "inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#ff3b30]/12 hover:bg-[#ff3b30] text-[#ff3b30] hover:text-white border border-[#ff3b30]/25 text-[12.5px] font-medium disabled:opacity-50 disabled:pointer-events-none transition-all cursor-pointer";

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <div className="min-w-0">
        <div className="text-[13px] font-medium">{label}</div>
        {description && <div className="text-[11.5px] text-[var(--text-secondary)]">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
          checked ? "bg-[var(--accent-primary)]" : "bg-black/20 dark:bg-white/20"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export function StatusBadge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
  children: React.ReactNode;
}) {
  const styles = {
    neutral: "bg-black/[0.06] dark:bg-white/[0.1] text-[var(--text-secondary)]",
    success: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25",
    warning: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25",
    danger: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25",
    info: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/25",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${styles[tone]}`}>
      {children}
    </span>
  );
}

export function AdminToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: "success" | "error" | "info"; message: string } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const Icon =
    toast.type === "error" ? AlertTriangle : toast.type === "success" ? CheckCircle2 : Info;
  const color =
    toast.type === "error"
      ? "border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300"
      : toast.type === "success"
      ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
      : "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300";

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[100] max-w-md rounded-[14px] px-4 py-3 border backdrop-blur-xl shadow-xl flex items-center gap-3 text-[13px] font-medium ${color}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="flex-1">{toast.message}</span>
      <button type="button" onClick={onDismiss} className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  danger = false,
  loading = false,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[110] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[18px] border border-[var(--os-separator)] bg-[var(--surface-primary)] shadow-2xl p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-[16px] font-bold">{title}</h3>
          {description && <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{description}</p>}
        </div>
        {children}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onCancel} disabled={loading} className={secondaryBtnClass}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={danger ? dangerBtnClass : primaryBtnClass}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function StringListEditor({
  label,
  items,
  onChange,
  placeholder = "Add item...",
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = React.useState("");
  const add = () => {
    const clean = draft.trim();
    if (!clean) return;
    onChange([...items, clean]);
    setDraft("");
  };
  return (
    <div className="space-y-2">
      <div className="text-[12px] font-medium">{label}</div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className={inputClass}
        />
        <button type="button" onClick={add} className={secondaryBtnClass}>
          Add
        </button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.08] text-[12px]"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="opacity-60 hover:opacity-100 hover:text-[#ff3b30]"
                aria-label={`Remove ${item}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
