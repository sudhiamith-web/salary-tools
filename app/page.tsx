import Link from "next/link";
import { CATEGORIES, tools } from "@/lib/tools";
import ToolSearchBox from "@/components/ToolSearchBox";

// Tools shown first. Slugs must exist in lib/tools.ts.
const POPULAR = [
  "in-hand-salary-calculator",
  "old-vs-new-regime-calculator",
  "offer-letter-comparator",
  "notice-period-buyout-calculator",
  "hra-exemption-calculator",
  "tax-saving-check",
];

const BLURBS: Record<(typeof CATEGORIES)[number], string> = {
  "Salary & Jobs": "Pay, offers, moving jobs or cities",
  "Income Tax": "Regimes, TDS, deductions, advance tax",
  "Capital Gains & Equity": "Shares, ESOPs, RSUs and property",
  "Investments & Loans": "Borrow, pay or invest",
  "PF, ESI & Compliance": "Statutory limits and state rules",
  "For HR & Payroll": "Structures, settlements and due dates",
};

const REFERENCES = [
  { href: "/minimum-wages", name: "Minimum wages by state" },
  { href: "/lwf-rates", name: "Labour Welfare Fund rates" },
  { href: "/holidays", name: "Public holidays" },
];

const anchor = (category: string) => category.toLowerCase().replace(/[^a-z]+/g, "-");

export default function Home() {
  const popular = POPULAR.flatMap((slug) => tools.filter((t) => t.slug === slug));

  return (
    <>
      <section className="border-b border-slate-200 bg-insightTint">
        <div className="mx-auto max-w-3xl px-6 py-16 text-center">
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-4">Built for working India</p>
          <h1 className="text-4xl md:text-5xl leading-tight mb-4">Know what actually lands in your account.</h1>
          <p className="text-charcoal/70 text-lg mb-8">
            {tools.length} free calculators for salary, tax and HR questions. No signup, and numbers you can check against your own payslip.
          </p>
          <ToolSearchBox />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6">
        <section className="py-12" aria-labelledby="popular">
          <h2 id="popular" className="text-2xl mb-5">Start here</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {popular.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="card block px-5 py-5 hover:border-accent transition-colors">
                <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-2">{t.category}</p>
                <h3 className="text-lg mb-1">{t.name}</h3>
                <p className="text-sm text-charcoal/60">{t.shortDesc}</p>
              </Link>
            ))}
          </div>
        </section>

        <section id="calculators" className="scroll-mt-24" aria-labelledby="all">
          <h2 id="all" className="text-2xl mb-4">All calculators</h2>
          <nav aria-label="Categories" className="flex flex-wrap gap-2 mb-8">
            {CATEGORIES.map((c) => (
              <a key={c} href={`#${anchor(c)}`} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink hover:border-accent hover:text-accent">
                {c} <span className="text-charcoal/40">{tools.filter((t) => t.category === c).length}</span>
              </a>
            ))}
          </nav>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {CATEGORIES.map((c) => (
              <div key={c} id={anchor(c)} className="card-flat scroll-mt-24 px-5 py-5">
                <h3 className="text-lg">{c}</h3>
                <p className="text-xs text-charcoal/50 mb-3">{BLURBS[c]}</p>
                <ul className="divide-y divide-slate-100">
                  {tools.filter((t) => t.category === c).map((t) => (
                    <li key={t.slug}>
                      <Link href={`/tools/${t.slug}`} className="group flex items-start justify-between gap-3 py-2.5">
                        <span>
                          <span className="block text-sm font-medium text-ink group-hover:text-accent">{t.name}</span>
                          <span className="block text-xs text-charcoal/50">{t.shortDesc}</span>
                        </span>
                        <span aria-hidden="true" className="text-charcoal/30 group-hover:text-accent">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="py-12" aria-labelledby="reference">
          <h2 id="reference" className="text-2xl mb-4">State reference tables</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {REFERENCES.map((r) => (
              <Link key={r.href} href={r.href} className="card-flat block px-5 py-4 text-sm font-medium text-ink hover:border-accent hover:text-accent">
                {r.name} ›
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
