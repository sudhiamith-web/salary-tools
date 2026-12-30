"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATEGORIES, tools } from "@/lib/tools";
import ToolSearchBox from "@/components/ToolSearchBox";

// One "Calculators" menu with search and every category. With many tools, a
// dropdown per category no longer fits the header, above all on phones.
export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 text-sm text-slate-300 hover:text-white">
        Calculators <span className={`text-xs transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 border-b border-slate-200 bg-white shadow-xl">
          <div className="mx-auto max-h-[75vh] max-w-6xl overflow-y-auto px-6 py-5">
            <div className="max-w-xl mb-5">
              <ToolSearchBox onNavigate={() => setOpen(false)} />
            </div>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {CATEGORIES.map((category) => (
                <div key={category}>
                  <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">{category}</p>
                  {tools.filter((t) => t.category === category).map((t) => (
                    <Link key={t.slug} href={`/tools/${t.slug}`} onClick={() => setOpen(false)} className="block py-1 text-sm text-charcoal/80 hover:text-accent">
                      {t.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
