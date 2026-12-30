"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { searchTools } from "@/lib/tools";

// Search over lib/tools.ts. Arrow keys move, Enter opens, Escape clears.
export default function ToolSearchBox({ placeholder = "Search calculators: notice, HRA, ESOP, loan…", onNavigate, autoFocus }: { placeholder?: string; onNavigate?: () => void; autoFocus?: boolean }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const listId = useId();
  const results = searchTools(query).slice(0, 8);
  const open = query.trim().length > 0;

  const done = () => {
    setQuery("");
    onNavigate?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") setQuery("");
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      router.push(`/tools/${results[Math.min(active, results.length - 1)].slug}`);
      done();
    }
  };

  return (
    <div className="relative">
      <input
        type="search"
        role="combobox"
        aria-label="Search calculators"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && results.length ? `${listId}-${active}` : undefined}
        autoFocus={autoFocus}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-ink shadow-sm placeholder:text-charcoal/40 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
      />
      {open && (
        <ul id={listId} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white py-2 text-left shadow-xl">
          {results.length === 0 && <li className="px-4 py-2 text-sm text-charcoal/60">No calculator matches. Try a shorter word.</li>}
          {results.map((t, i) => (
            <li key={t.slug} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <Link href={`/tools/${t.slug}`} onClick={done} onMouseEnter={() => setActive(i)} className={`block px-4 py-2 ${i === active ? "bg-accentTint" : ""}`}>
                <span className="block text-sm font-medium text-ink">{t.name}</span>
                <span className="block text-xs text-charcoal/60">{t.category}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
