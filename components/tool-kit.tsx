"use client";

// Form, share and export pieces shared by the newer tools.
import { useState } from "react";

export const inputCls = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent disabled:bg-slate-100 disabled:text-charcoal/50";
export const selectCls = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";
const buttonCls = "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent";

export function NumberField({ label, value, onChange, step = 1000, hint, disabled }: { label: string; value: number; onChange: (v: number) => void; step?: number; hint?: string; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink block mb-1.5">{label}</span>
      <input type="number" min={0} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className={inputCls} />
      {hint && <span className="block text-xs text-charcoal/50 mt-1">{hint}</span>}
    </label>
  );
}

export function SelectField({ label, value, onChange, options, hint }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink block mb-1.5">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectCls}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>{text}</option>
        ))}
      </select>
      {hint && <span className="block text-xs text-charcoal/50 mt-1">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`rounded-md border px-3 py-2 text-sm font-medium ${value === v ? "border-accent bg-accentTint text-accent" : "border-slate-300 bg-white text-charcoal/70"}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "good" | "bad" }) {
  return (
    <div className="card px-5 py-4">
      <p className="text-xs uppercase tracking-wide text-charcoal/50 font-semibold mb-1">{label}</p>
      <p className={`font-mono text-2xl break-words ${tone === "good" ? "text-ledger" : tone === "bad" ? "text-rust" : "text-ink"}`}>{value}</p>
      {note && <p className="text-xs text-charcoal/50 mt-1">{note}</p>}
    </div>
  );
}

/** Reads a shared link. Anything malformed keeps the default. */
export function readQuery<T extends object>(defaults: T, allowed: Partial<Record<keyof T, readonly string[]>> = {}): T {
  const q = new URLSearchParams(window.location.search);
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const [key, fallback] of Object.entries(defaults)) {
    const v = q.get(key);
    if (v === null) continue;
    const list = allowed[key as keyof T];
    if (typeof fallback === "boolean") out[key] = v === "1";
    else if (typeof fallback === "number" || fallback === null) {
      if (v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0) out[key] = Number(v);
    } else if (!list || list.includes(v)) out[key] = v;
  }
  return out as T;
}

export function ActionBar({ state, onReset, onPng, children }: { state: object; onReset: () => void; onPng: () => void; children?: React.ReactNode }) {
  const [notice, setNotice] = useState("");
  const share = async () => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(state)) if (v !== null) q.set(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
    const url = `${window.location.origin}${window.location.pathname}?${q}`;
    window.history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied. It contains the figures you entered.");
    } catch {
      setNotice("The link is now in your address bar. It contains the figures you entered.");
    }
  };
  const reset = () => {
    onReset();
    setNotice("");
    window.history.replaceState(null, "", window.location.pathname);
  };
  return (
    <div className="card-flat px-5 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>{children}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonCls} onClick={share}>Copy shareable link</button>
        <button type="button" className={buttonCls} onClick={onPng}>Download summary PNG</button>
        <button type="button" className={buttonCls} onClick={reset}>Reset sample</button>
      </div>
      <p role="status" className="w-full text-xs text-charcoal/60 empty:hidden">{notice}</p>
    </div>
  );
}

export function downloadSummaryPng(opts: { file: string; kicker: string; title: string; rows: [string, string][]; footer: string }) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 210 + opts.rows.length * 45;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = (value: string, x: number, y: number, color: string, font: string, width = 860) => {
    ctx.fillStyle = color;
    ctx.font = `${font} sans-serif`;
    ctx.fillText(value, x, y, width);
  };
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  text(`SALARY-TOOLS.COM  •  ${opts.kicker}`, 48, 56, "#A78BFA", "bold 16px");
  text(opts.title, 48, 100, "#ffffff", "bold 28px");
  opts.rows.forEach(([label, value], i) => {
    const y = 160 + i * 45;
    text(label, 48, y, "#CBD5E1", "18px", 520);
    text(value, 620, y, "#ffffff", "bold 18px", 300);
  });
  text(opts.footer, 48, canvas.height - 30, "#9CA3AF", "14px");
  const link = document.createElement("a");
  link.download = opts.file;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
