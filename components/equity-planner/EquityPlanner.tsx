"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MANUAL_SLABS, planEquity, type GrantType, type Holding, type TaxMode } from "@/lib/calculators/equityPlan";
import { formatINR } from "@/lib/calculators/salary";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import Breadcrumb from "@/components/Breadcrumb";
import FAQAccordion from "@/components/FAQAccordion";
import InsightBanner from "@/components/InsightBanner";
import RelatedTools from "@/components/RelatedTools";
import { FormulaBox } from "@/components/ToolArticle";
import { ActionBar, NumberField, Segmented, SelectField, Stat, downloadSummaryPng, readQuery } from "@/components/tool-kit";

const SAMPLE = {
  type: "esop",
  units: 4000,
  strike: 50,
  fmv: 450,
  salePrice: 750,
  schedule: "25,25,25,25",
  v1: 25,
  v2: 25,
  v3: 25,
  v4: 25,
  holding: "ltcg",
  taxMode: "30",
  salary: 2500000,
};

const SCHEDULES: [string, string][] = [
  ["25,25,25,25", "Even: 25 / 25 / 25 / 25"],
  ["10,20,30,40", "Back-loaded: 10 / 20 / 30 / 40"],
  ["5,15,40,40", "Heavily back-loaded: 5 / 15 / 40 / 40"],
  ["custom", "Custom"],
];

const TAX_OPTIONS: [string, string][] = [
  ...Object.entries(MANUAL_SLABS).map(([k, m]) => [k, m.label] as [string, string]),
  ["auto", "Work it out from my salary (New Regime)"],
];

const lakh = (n: number) => `${n < 0 ? "-" : ""}₹${(Math.abs(n) / 100000).toFixed(2)}L`;

export default function EquityPlanner() {
  const [s, setS] = useState(SAMPLE);
  const set = <K extends keyof typeof SAMPLE>(k: K) => (v: (typeof SAMPLE)[K]) => setS((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    if (window.location.search)
      setS(readQuery(SAMPLE, { type: ["esop", "rsu"], schedule: SCHEDULES.map((x) => x[0]), holding: ["ltcg", "stcg"], taxMode: TAX_OPTIONS.map((x) => x[0]) }));
  }, []);

  const r = useMemo(() => {
    const vest = s.schedule === "custom" ? [s.v1, s.v2, s.v3, s.v4] : s.schedule.split(",").map(Number);
    return planEquity({ ...s, type: s.type as GrantType, holding: s.holding as Holding, taxMode: s.taxMode as TaxMode, vest });
  }, [s]);

  const isEsop = s.type === "esop";
  const otherHolding = useMemo(() => {
    const vest = s.schedule === "custom" ? [s.v1, s.v2, s.v3, s.v4] : s.schedule.split(",").map(Number);
    return planEquity({ ...s, type: s.type as GrantType, holding: "ltcg", taxMode: s.taxMode as TaxMode, vest });
  }, [s]);
  const ltcgSaving = s.holding === "stcg" ? r.cgTax - otherHolding.cgTax : 0;

  const bar = [
    { label: "You keep", value: Math.max(0, r.net), cls: "bg-accentDark" },
    { label: "Exercise cost", value: r.exerciseCost, cls: "bg-gold" },
    { label: "Tax at vest or exercise", value: r.perqTax, cls: "bg-rust" },
    { label: "Tax at sale", value: r.cgTax, cls: "bg-accentLight" },
  ];
  const barTotal = Math.max(1, bar.reduce((a, b) => a + b.value, 0));

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/#calculators" }, { label: "ESOP & RSU Vesting Planner" }]} />
      <h1 className="text-3xl mb-2">ESOP &amp; RSU Tax and Vesting Cashflow Planner</h1>
      <p className="text-charcoal/60 mb-8 max-w-2xl">
        A four-year view of a grant: the cash you need before you can sell, tax at both stages and what is left, for unlisted Indian start-up ESOPs and foreign-listed RSUs.
      </p>

      <ActionBar
        state={s}
        onReset={() => setS(SAMPLE)}
        onPng={() =>
          downloadSummaryPng({
            file: "esop-rsu-plan-salary-tools.png",
            kicker: isEsop ? "START-UP ESOP PLAN" : "FOREIGN RSU PLAN",
            title: `Net after tax: ${lakh(r.net)}`,
            rows: [
              ["Gross sale value", lakh(r.gross)],
              ["Exercise cost", lakh(r.exerciseCost)],
              ["Tax at vest or exercise", lakh(r.perqTax)],
              ["Tax at sale", lakh(r.cgTax)],
              ["Total tax as % of sale value", `${r.taxDrag.toFixed(1)}%`],
            ],
            footer: "Estimate only. Income-tax Act, 2025.",
          })
        }
      >
        <Segmented label="Grant type" value={s.type} onChange={set("type")} options={[["esop", "Indian start-up ESOP"], ["rsu", "Foreign-listed RSU"]]} />
      </ActionBar>

      <div className="hero-box mb-6 flex flex-wrap justify-between gap-4" aria-live="polite">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Net after tax, all four years</p>
          <p className="font-display text-3xl text-ink">{lakh(r.net)}</p>
          <p className="text-sm text-charcoal/60 mt-1">Sale value {lakh(r.gross)}, total tax {lakh(r.perqTax + r.cgTax)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Tax as share of sale value</p>
          <p className="font-display text-3xl text-ink">{r.taxDrag.toFixed(1)}%</p>
        </div>
      </div>

      {isEsop && r.upfront > 0 && (
        <div className="callout-warn mb-6">
          If you exercise all {r.units.toLocaleString("en-IN")} options before you can sell, you need about <strong>{formatINR(r.upfront)}</strong> in cash: {formatINR(r.exerciseCost)} to exercise and {formatINR(r.perqTax)} in tax.
        </div>
      )}
      {!isEsop && r.perqTax > 0 && (
        <div className="callout-warn mb-6">
          Employers usually sell some shares at vesting to pay about {formatINR(r.perqTax)} of tax. Report vested foreign shares in Schedule FA, even if you sell nothing.
        </div>
      )}
      {s.schedule === "custom" && Math.round(r.vestTotal) !== 100 && (
        <div className="callout-warn mb-6">Your vesting percentages add up to {r.vestTotal}%, not 100%.</div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] gap-6 mb-8 items-start">
        <section className="card px-5 py-5 grid sm:grid-cols-2 gap-4" aria-label="Inputs">
          <NumberField label="Units granted" value={s.units} onChange={set("units")} step={100} />
          <NumberField label="Exercise price (₹)" value={isEsop ? s.strike : 0} onChange={set("strike")} step={10} disabled={!isEsop} />
          <NumberField label={isEsop ? "FMV at exercise (₹)" : "FMV at vesting (₹)"} value={s.fmv} onChange={set("fmv")} step={25} />
          <NumberField label="Expected sale price (₹)" value={s.salePrice} onChange={set("salePrice")} step={25} />
          <div className="sm:col-span-2">
            <SelectField label="Vesting over 4 years" value={s.schedule} onChange={set("schedule")} options={SCHEDULES} />
          </div>
          {s.schedule === "custom" && (
            <div className="sm:col-span-2 grid grid-cols-2 gap-4">
              {(["v1", "v2", "v3", "v4"] as const).map((k, i) => (
                <NumberField key={k} label={`Year ${i + 1} (%)`} value={s[k]} onChange={set(k)} step={5} />
              ))}
            </div>
          )}
          <div className="sm:col-span-2">
            <SelectField label="Your tax rate" value={s.taxMode} onChange={set("taxMode")} options={TAX_OPTIONS} />
          </div>
          {s.taxMode === "auto" && (
            <div className="sm:col-span-2">
              <NumberField label="Annual salary, without this grant (₹)" value={s.salary} onChange={set("salary")} step={50000} />
            </div>
          )}
          <div className="sm:col-span-2">
            <SelectField label="Held after vesting or exercise" value={s.holding} onChange={set("holding")} options={[["ltcg", "More than 24 months (long-term)"], ["stcg", "24 months or less (short-term)"]]} />
          </div>
          <p className="text-xs text-charcoal/50 sm:col-span-2">Enter prices in rupees. For foreign shares, convert at the SBI TT buying rate the tax rules specify.</p>
        </section>

        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Stat label="Sale value" value={lakh(r.gross)} note={`${r.units.toLocaleString("en-IN")} units at ${formatINR(s.salePrice)}`} />
            <Stat label="Cash needed before sale" value={lakh(r.upfront)} note="Exercise cost plus tax at vest or exercise" tone="bad" />
            <Stat label="Tax at sale" value={lakh(r.cgTax)} note={s.holding === "ltcg" ? "Long-term, 12.5% plus surcharge and cess" : "Short-term, at slab rate"} />
            <Stat label="You keep" value={lakh(r.net)} note="After cost and both taxes" tone={r.net >= 0 ? "good" : "bad"} />
          </div>
          <div className="card px-6 py-5">
            <h2 className="text-lg mb-3">Where the sale value goes</h2>
            <div className="flex h-7 overflow-hidden rounded-lg bg-paperDark mb-3">
              {bar.map((b) => (
                <div key={b.label} className={b.cls} style={{ width: `${(b.value / barTotal) * 100}%` }} title={`${b.label}: ${formatINR(b.value)}`} />
              ))}
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-charcoal/60">
              {bar.map((b) => (
                <span key={b.label} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${b.cls}`} />{b.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {ltcgSaving > 0 && (
        <div className="mb-8">
          <InsightBanner message={`Holding each tranche for more than 24 months would cut tax at sale by ${formatINR(ltcgSaving)}. The share price can fall while you wait.`} />
        </div>
      )}
      {r.capitalLoss > 0 && (
        <div className="callout-warn mb-8">The sale price is below FMV, a capital loss of {formatINR(r.capitalLoss)}. The tax already paid at vest or exercise is not refunded; the loss can only be set off against capital gains under the usual rules.</div>
      )}

      <h2 className="text-xl mb-4">Year by year</h2>
      <div className="card-flat overflow-x-auto mb-20">
        <table className="w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              {["Vesting year", "Units", "Exercise cost", "Tax at vest", "Tax at sale", "Net"].map((h, i) => (
                <th key={h} className={`px-4 py-2 font-medium ${i ? "text-right" : "text-left"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {r.tranches.map((t) => (
              <tr key={t.year} className="border-t border-slate-100 font-mono">
                <td className="px-4 py-2 font-body text-ink">Year {t.year} ({t.pct}%)</td>
                {[t.units.toLocaleString("en-IN"), formatINR(t.exerciseCost), formatINR(t.perqTax), formatINR(t.cgTax), formatINR(t.net)].map((v, i) => (
                  <td key={i} className="px-4 py-2 text-right">{v}</td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-slate-200 bg-accentTint/50 font-mono font-semibold">
              <td className="px-4 py-2 font-body text-ink">Total</td>
              {[r.units.toLocaleString("en-IN"), formatINR(r.exerciseCost), formatINR(r.perqTax), formatINR(r.cgTax), formatINR(r.net)].map((v, i) => (
                <td key={i} className="px-4 py-2 text-right">{v}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "two-stages",
              label: "Two tax stages",
              content: (
                <>
                  <p>Shares are taxed when you get them and again when you sell. The first stage is salary, so your employer deducts TDS on it.</p>
                  <FormulaBox>Salary perquisite = (FMV − exercise price) × shares{"\n"}Capital gain = (sale price − FMV) × shares</FormulaBox>
                  <p>For a single exercise or vest, see the <Link href="/tools/esop-tax-calculator" className="text-accent underline">ESOP Tax Calculator</Link> or the <Link href="/tools/rsu-tax-calculator" className="text-accent underline">US Stocks &amp; RSU Tax Calculator</Link>.</p>
                </>
              ),
            },
            {
              id: "holding",
              label: "Holding period",
              content: <p>Unlisted Indian shares and shares listed only abroad become long-term after more than 24 months, counted from allotment or vesting, not from the grant date. Each tranche has its own clock. Shares listed in India follow different rules (12 months) and are not covered here.</p>,
            },
            {
              id: "deferral",
              label: "Start-up deferral",
              content: <p>Employees of an eligible start-up (one holding the section 80-IAC certificate, not just DPIIT recognition) can defer paying tax on the perquisite until the earliest of 60 months from the end of the tax year of allotment, sale of the shares, or leaving the employer. It delays the tax and does not remove it. This planner shows the tax as due at exercise.</p>,
            },
            {
              id: "assumptions",
              label: "Assumptions",
              content: <p>All tranches use one FMV and one sale price, which real grants will not. With a chosen tax rate, the rate applies to the whole amount. With the salary option, the same salary is assumed each year. Foreign tax withheld, tax credit and currency movement are not modelled.</p>,
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            { question: "Why do I owe tax on shares I have not sold?", answer: "The discount you receive counts as salary in the year you exercise or the shares vest, even if there is no market to sell them in." },
            { question: "Do foreign-listed RSUs get the ₹1.25 lakh long-term exemption?", answer: "No. That exemption is for listed equity on which Securities Transaction Tax is paid in India. Foreign shares are taxed at 12.5% on the whole long-term gain." },
            { question: "When does the 24-month clock start?", answer: "On the vesting date for RSUs and the allotment date for exercised ESOPs. The grant date does not count." },
            { question: "Do unsold US shares need to be reported?", answer: "A resident and ordinarily resident taxpayer reports foreign shares and accounts in Schedule FA on a calendar-year basis, whether or not anything was sold." },
          ]}
        />
      </div>

      <RelatedTools currentSlug="esop-rsu-vesting-planner" />
    </div>
  );
}
