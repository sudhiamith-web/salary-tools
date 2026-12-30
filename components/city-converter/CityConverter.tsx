"use client";

import { useEffect, useMemo, useState } from "react";
import { CITY_DATA, HOUSING, LIFESTYLE, cityCosts, compareCities, type CityCosts, type CityKey, type Housing, type Lifestyle } from "@/lib/calculators/cityCompare";
import { formatINR } from "@/lib/calculators/salary";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import Breadcrumb from "@/components/Breadcrumb";
import FAQAccordion from "@/components/FAQAccordion";
import InsightBanner from "@/components/InsightBanner";
import RelatedTools from "@/components/RelatedTools";
import { FormulaBox } from "@/components/ToolArticle";
import { ActionBar, NumberField, SelectField, Stat, downloadSummaryPng, readQuery } from "@/components/tool-kit";

const SAMPLE = {
  pay: 2000000,
  from: "bengaluru",
  to: "pune",
  lifestyle: "couple",
  housing: "2bhk",
  rentFrom: null as number | null,
  rentTo: null as number | null,
};

const CITY_OPTIONS: [string, string][] = Object.entries(CITY_DATA).map(([k, c]) => [k, c.name]);
const lakh = (n: number) => `₹${(n / 100000).toFixed(2)}L`;
const signed = (n: number) => `${Math.round(n) > 0 ? "+" : ""}${formatINR(n)}`;

const SEGMENTS = [
  { key: "rent", label: "Rent", cls: "bg-accentDark" },
  { key: "commute", label: "Commute", cls: "bg-gold" },
  { key: "living", label: "Groceries, bills and dining", cls: "bg-accentLight" },
  { key: "save", label: "Savings", cls: "bg-ledger" },
] as const;

function Bar({ costs, savings }: { costs: CityCosts; savings: number }) {
  const parts = { rent: costs.rent, commute: costs.commute, living: costs.living, save: Math.max(0, savings) };
  const total = Math.max(1, parts.rent + parts.commute + parts.living + parts.save);
  return (
    <div className="mb-4">
      <div className="flex justify-between gap-3 text-sm font-medium text-ink mb-1.5">
        <span>{costs.name}</span>
        <span className={savings < 0 ? "text-rust" : ""}>Savings {formatINR(savings)} a month</span>
      </div>
      <div className="flex h-7 overflow-hidden rounded-lg bg-paperDark">
        {SEGMENTS.map((s) => (
          <div key={s.key} className={s.cls} style={{ width: `${(parts[s.key] / total) * 100}%` }} title={`${s.label}: ${formatINR(parts[s.key])}`} />
        ))}
      </div>
    </div>
  );
}

export default function CityConverter() {
  const [s, setS] = useState(SAMPLE);
  const set = <K extends keyof typeof SAMPLE>(k: K) => (v: (typeof SAMPLE)[K]) => setS((o) => ({ ...o, [k]: v }));
  const keys = CITY_OPTIONS.map((c) => c[0]);

  useEffect(() => {
    if (window.location.search)
      setS(readQuery(SAMPLE, { from: keys, to: keys, lifestyle: Object.keys(LIFESTYLE), housing: Object.keys(HOUSING) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const r = useMemo(
    () => compareCities({ ...s, from: s.from as CityKey, to: s.to as CityKey, lifestyle: s.lifestyle as Lifestyle, housing: s.housing as Housing }),
    [s]
  );
  const { from, to } = r;
  const rentPreset = (key: string) => cityCosts(key as CityKey, s.lifestyle as Lifestyle, s.housing as Housing).rent;

  // Changing city or home size brings back the preset rent.
  const pickCity = (side: "from" | "to") => (v: string) => setS((o) => ({ ...o, [side]: v, [side === "from" ? "rentFrom" : "rentTo"]: null }));

  const rows: [string, number, number, boolean?][] = [
    ["Monthly in-hand at your current pay", r.inHandFrom, r.inHandTo],
    ["Rent", from.rent, to.rent],
    ["Commute and fuel", from.commute, to.commute],
    ["Groceries, bills and dining", from.living, to.living],
    ["Total monthly costs", from.total, to.total, true],
    ["Monthly savings", r.saveFrom, r.saveTo, true],
  ];

  const reference = (Object.keys(CITY_DATA) as CityKey[])
    .filter((k) => k !== "bengaluru")
    .map((k) => ({ k, ...compareCities({ pay: 2000000, from: "bengaluru", to: k, lifestyle: "couple", housing: "2bhk", rentFrom: null, rentTo: null }) }));

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/#calculators" }, { label: "City Salary Converter" }]} />
      <h1 className="text-3xl mb-2">City-to-City Salary Converter (Purchasing Power)</h1>
      <p className="text-charcoal/60 mb-8 max-w-2xl">
        The annual fixed pay you would need in another Indian city to save the same amount each month, after rent, living costs, income tax, PF and Professional Tax.
      </p>

      <ActionBar
        state={s}
        onReset={() => setS(SAMPLE)}
        onPng={() =>
          downloadSummaryPng({
            file: "city-salary-comparison-salary-tools.png",
            kicker: "CITY SALARY COMPARISON",
            title: `${lakh(s.pay)} in ${from.name} ≈ ${lakh(r.equivalent)} in ${to.name}`,
            rows: [
              [`Monthly costs, ${from.name}`, formatINR(from.total)],
              [`Monthly costs, ${to.name}`, formatINR(to.total)],
              ["Savings change at the same pay", `${signed(r.saveDelta)} a month`],
              ["Pay change needed", `${r.diffPct > 0 ? "+" : ""}${r.diffPct.toFixed(1)}%`],
            ],
            footer: "Living costs are planning assumptions, not a price index. New Regime, FY 2026-27.",
          })
        }
      >
        <p className="text-sm text-charcoal/60">City costs are rough assumptions. Replace the rent with your own for a better answer.</p>
      </ActionBar>

      <div className="hero-box mb-6 flex flex-wrap justify-between gap-4" aria-live="polite">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Pay needed in {to.name}</p>
          <p className="font-display text-3xl text-ink">{lakh(r.equivalent)}</p>
          <p className="text-sm text-charcoal/60 mt-1">Saves about the same as {lakh(s.pay)} in {from.name}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Change from today</p>
          <p className={`font-display text-3xl ${r.diffPct > 0 ? "text-rust" : "text-ledger"}`}>{r.diffPct > 0 ? "+" : ""}{r.diffPct.toFixed(1)}%</p>
        </div>
      </div>

      {r.saveFrom < 0 && (
        <div className="callout-warn mb-6">At these costs your pay does not cover monthly spending in {from.name}. Check the lifestyle, home size and rent.</div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] gap-6 mb-8 items-start">
        <section className="card px-5 py-5 grid sm:grid-cols-2 gap-4" aria-label="Inputs">
          <div className="sm:col-span-2">
            <NumberField label="Current annual fixed pay (₹)" value={s.pay} onChange={set("pay")} step={50000} />
          </div>
          <SelectField label="Current city" value={s.from} onChange={pickCity("from")} options={CITY_OPTIONS} />
          <SelectField label="Target city" value={s.to} onChange={pickCity("to")} options={CITY_OPTIONS} />
          <button type="button" className="sm:col-span-2 justify-self-end text-xs font-semibold text-accent underline" onClick={() => setS((o) => ({ ...o, from: o.to, to: o.from, rentFrom: o.rentTo, rentTo: o.rentFrom }))}>
            Swap cities
          </button>
          <SelectField label="Household" value={s.lifestyle} onChange={set("lifestyle")} options={Object.entries(LIFESTYLE).map(([k, v]) => [k, v.label] as [string, string])} />
          <SelectField label="Home" value={s.housing} onChange={(v) => setS((o) => ({ ...o, housing: v, rentFrom: null, rentTo: null }))} options={Object.entries(HOUSING).map(([k, v]) => [k, v.label] as [string, string])} />
          <NumberField label={`Rent in ${from.name} (₹/month)`} value={s.rentFrom ?? rentPreset(s.from)} onChange={set("rentFrom")} />
          <NumberField label={`Rent in ${to.name} (₹/month)`} value={s.rentTo ?? rentPreset(s.to)} onChange={set("rentTo")} />
        </section>

        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Stat label="Monthly cost gap" value={signed(r.expenseDelta)} note={`${formatINR(from.total)} → ${formatINR(to.total)}`} tone={r.expenseDelta > 0 ? "bad" : "good"} />
            <Stat label="Savings if pay stays same" value={signed(r.saveDelta)} note="Change per month" tone={r.saveDelta < 0 ? "bad" : "good"} />
          </div>
          <div className="card px-6 py-5">
            <h2 className="text-lg mb-3">Monthly take-home at current pay</h2>
            <Bar costs={from} savings={r.saveFrom} />
            <Bar costs={to} savings={r.saveTo} />
            <div className="flex flex-wrap gap-4 text-xs text-charcoal/60">
              {SEGMENTS.map((x) => (
                <span key={x.key} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${x.cls}`} />{x.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {r.saveDelta > 0 && (
        <div className="mb-8">
          <InsightBanner message={`Moving at the same pay would save about ${formatINR(r.saveDelta * 12)} more a year.`} />
        </div>
      )}

      <h2 className="text-xl mb-4">Line by line</h2>
      <div className="card-flat overflow-x-auto mb-16">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">Per month</th>
              <th className="px-4 py-2 text-right font-medium">{from.name}</th>
              <th className="px-4 py-2 text-right font-medium">{to.name}</th>
              <th className="px-4 py-2 text-right font-medium">Difference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b, strong]) => (
              <tr key={label} className={`border-t border-slate-100 ${strong ? "bg-accentTint/50 font-semibold" : ""}`}>
                <td className="px-4 py-2 text-ink">{label}</td>
                <td className="px-4 py-2 text-right font-mono">{formatINR(a)}</td>
                <td className="px-4 py-2 text-right font-mono">{formatINR(b)}</td>
                <td className="px-4 py-2 text-right font-mono">{signed(b - a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-xl mb-1">What ₹20 lakh in Bengaluru equals elsewhere</h2>
      <p className="text-sm text-charcoal/60 mb-4">Couple in a 2 BHK, using the preset costs below.</p>
      <div className="card-flat overflow-x-auto mb-20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">City</th>
              <th className="px-4 py-2 text-right font-medium">2 BHK rent</th>
              <th className="px-4 py-2 text-right font-medium">Professional Tax a year</th>
              <th className="px-4 py-2 text-right font-medium">Equivalent pay</th>
            </tr>
          </thead>
          <tbody>
            {reference.map((x) => (
              <tr key={x.k} className="border-t border-slate-100 font-mono">
                <td className="px-4 py-2 font-body text-ink">{x.to.name}</td>
                <td className="px-4 py-2 text-right">{formatINR(x.to.rent)}</td>
                <td className="px-4 py-2 text-right">{formatINR(x.to.annualPt)}</td>
                <td className="px-4 py-2 text-right text-ink">{lakh(x.equivalent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "method",
              label: "Method",
              content: (
                <>
                  <p>First your monthly savings are worked out where you live now. Then the tool finds the pay that leaves the same savings after the other city&apos;s costs.</p>
                  <FormulaBox>Savings = in-hand − rent − commute − living{"\n"}Find pay where savings in the new city = savings today</FormulaBox>
                </>
              ),
            },
            {
              id: "costs",
              label: "About the city costs",
              content: <p>The rent, commute and living figures are planning assumptions set for this tool. They are not an official cost-of-living index, and rents differ a lot between neighbourhoods. Enter the rent you actually expect to pay.</p>,
            },
            {
              id: "tax",
              label: "Tax and deductions",
              content: <p>Income tax uses the New Regime. PF is 12% of Basic (taken as half of pay) up to the ₹25,000 wage ceiling. Professional Tax uses the top salary band; the Tier-2 preset assumes none, though many states levy it. HRA benefit under the Old Regime is not included.</p>,
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            { question: "Should I ask for the equivalent pay figure?", answer: "Treat it as a floor for keeping your savings level. A move also has one-off costs such as deposit, brokerage and shifting, which are not included." },
            { question: "Which cities have no Professional Tax?", answer: "Delhi, Haryana and Uttar Pradesh do not levy it, so Delhi, Gurugram and Noida salaries have no such deduction." },
            { question: "Are the living costs exact?", answer: "No. They are rough midpoints for comparison. Your rent, school fees and commute may be very different." },
          ]}
        />
      </div>

      <RelatedTools currentSlug="city-salary-converter" />
    </div>
  );
}
