"use client";

import { useEffect, useMemo, useState } from "react";
import { computeNotice, grossUp, type Basis, type NoticeInput } from "@/lib/calculators/noticeBuyout";
import { formatINR } from "@/lib/calculators/salary";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import Breadcrumb from "@/components/Breadcrumb";
import FAQAccordion from "@/components/FAQAccordion";
import InsightBanner from "@/components/InsightBanner";
import RelatedTools from "@/components/RelatedTools";
import { FormulaBox } from "@/components/ToolArticle";
import { ActionBar, NumberField, SelectField, Stat, downloadSummaryPng, readQuery } from "@/components/tool-kit";

const SAMPLE = {
  monthlyGross: 150000,
  monthlyBasic: 75000,
  totalNotice: 90,
  daysServed: 45,
  basis: "gross",
  divisor: 30,
  earnedLeaves: 10,
  leaveBasis: "basic",
  reimbursed: true,
  taxRate: "auto",
  newAnnualSalary: 1800000,
};

const RATES: [string, string][] = [
  ["auto", "Work it out from new salary"],
  ["0.104", "10% + cess (10.4%)"],
  ["0.156", "15% + cess (15.6%)"],
  ["0.208", "20% + cess (20.8%)"],
  ["0.26", "25% + cess (26%)"],
  ["0.312", "30% + cess (31.2%)"],
];

const BASES: [string, string][] = [["gross", "Gross monthly salary"], ["basic", "Basic salary only"]];

const toInput = (s: typeof SAMPLE): NoticeInput => ({
  ...s,
  basis: s.basis as Basis,
  leaveBasis: s.leaveBasis as Basis,
  taxRate: s.taxRate === "auto" ? "auto" : Number(s.taxRate),
});

export default function NoticeBuyout() {
  const [s, setS] = useState(SAMPLE);
  const set = <K extends keyof typeof SAMPLE>(k: K) => (v: (typeof SAMPLE)[K]) => setS((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    if (window.location.search)
      setS(readQuery(SAMPLE, { basis: ["gross", "basic"], leaveBasis: ["gross", "basic"], taxRate: RATES.map((r) => r[0]) }));
  }, []);

  const r = useMemo(() => computeNotice(toInput(s)), [s]);
  const days = `${r.shortfallDays} day${r.shortfallDays === 1 ? "" : "s"}`;

  const headline =
    r.shortfallDays === 0 ? "No buyout: full notice served" : r.netPayable === 0 ? "Your leave covers it" : formatINR(r.netPayable);
  const subline =
    r.netPayable === 0
      ? `Leave payable to you: ${formatINR(r.surplusLeave)}`
      : s.reimbursed
        ? `Ask your new employer for about ${formatINR(r.reimbursement)} to cover it after tax`
        : `To be recovered for ${days} of notice not served`;

  const perExtraDay = r.netPayable > 0 ? Math.min(r.perDayRecovery, r.netPayable) : 0;

  const rows: [string, string, string, boolean?][] = [
    ["Notice not served", `${s.totalNotice} − ${s.daysServed} days`, days],
    ["Recovery per day", `${s.basis === "gross" ? "Gross" : "Basic"} ÷ ${s.divisor}`, formatINR(r.perDayRecovery)],
    ["Buyout recovery", `${days} × ${formatINR(r.perDayRecovery)}`, formatINR(r.grossBuyout)],
    ["Less: earned leave", `${s.earnedLeaves} × ${formatINR(r.perDayLeave)}`, `−${formatINR(r.leaveOffset)}`],
    r.surplusLeave > 0
      ? ["Leave payable to you", "Full and final estimate", formatINR(r.surplusLeave), true]
      : ["Net buyout you pay", "Full and final estimate", formatINR(r.netPayable), true],
    ...(s.reimbursed
      ? ([
          ["Tax on the reimbursement", `${(r.effectiveRate * 100).toFixed(1)}% of the amount`, formatINR(r.taxOnReimbursement)],
          ["Reimbursement to ask for", "Net buyout plus its tax", formatINR(r.reimbursement), true],
        ] as [string, string, string, boolean?][])
      : []),
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/#calculators" }, { label: "Notice Period Buyout Calculator" }]} />
      <h1 className="text-3xl mb-2">Notice Period Buyout Calculator</h1>
      <p className="text-charcoal/60 mb-8 max-w-2xl">
        What your employer may recover in your full and final settlement if you leave early, what your leave balance offsets, and how much to ask a new employer for.
      </p>

      <ActionBar
        state={s}
        onReset={() => setS(SAMPLE)}
        onPng={() =>
          downloadSummaryPng({
            file: "notice-buyout-salary-tools.png",
            kicker: "NOTICE PERIOD BUYOUT ESTIMATE",
            title: `${days} of notice not served`,
            rows: [
              ["Buyout recovery", formatINR(r.grossBuyout)],
              ["Less: earned leave", `−${formatINR(r.leaveOffset)}`],
              ["Net buyout you pay", formatINR(r.netPayable)],
              ...(s.reimbursed ? ([["Reimbursement to ask for", formatINR(r.reimbursement)]] as [string, string][]) : []),
            ],
            footer: "Estimate only. Your contract decides the recovery basis and divisor.",
          })
        }
      >
        <p className="text-sm text-charcoal/60">Tax: New Regime, FY 2026-27. Check your appointment letter for the recovery basis.</p>
      </ActionBar>

      <div className="hero-box mb-6 flex flex-wrap justify-between gap-4" aria-live="polite">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Net buyout after leave</p>
          <p className="font-display text-3xl text-ink">{headline}</p>
          <p className="text-sm text-charcoal/60 mt-1">{subline}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Shortfall</p>
          <p className="font-display text-3xl text-ink">{days}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] gap-6 mb-8 items-start">
        <section className="card px-5 py-5 grid sm:grid-cols-2 gap-4" aria-label="Inputs">
          <NumberField label="Monthly gross (₹)" value={s.monthlyGross} onChange={set("monthlyGross")} step={5000} />
          <NumberField label="Monthly Basic (₹)" value={s.monthlyBasic} onChange={set("monthlyBasic")} step={2500} />
          <NumberField label="Notice period (days)" value={s.totalNotice} onChange={set("totalNotice")} step={1} />
          <NumberField label="Days you will serve" value={s.daysServed} onChange={set("daysServed")} step={1} />
          <SelectField label="Recovery is on" value={s.basis} onChange={set("basis")} options={BASES} />
          <SelectField label="Days in a month" value={String(s.divisor)} onChange={(v) => set("divisor")(Number(v))} options={[["30", "30 calendar days"], ["26", "26 working days"], ["22", "22 business days"]]} />
          <NumberField label="Earned leave balance (days)" value={s.earnedLeaves} onChange={set("earnedLeaves")} step={1} />
          <SelectField label="Leave is valued on" value={s.leaveBasis} onChange={set("leaveBasis")} options={BASES} />
          <label className="flex items-start gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={s.reimbursed} onChange={(e) => set("reimbursed")(e.target.checked)} className="mt-1 accent-accent" />
            My new employer will reimburse the buyout
          </label>
          {s.reimbursed && (
            <>
              <SelectField label="Tax on reimbursement" value={s.taxRate} onChange={set("taxRate")} options={RATES} />
              {s.taxRate === "auto" && <NumberField label="New annual salary (₹)" value={s.newAnnualSalary} onChange={set("newAnnualSalary")} step={50000} />}
            </>
          )}
        </section>

        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Stat label="Buyout recovery" value={formatINR(r.grossBuyout)} note={`${formatINR(r.perDayRecovery)} a day`} tone="bad" />
            <Stat label="Leave offset" value={formatINR(r.leaveOffset)} note={`${formatINR(r.perDayLeave)} a day`} tone="good" />
          </div>
          <div className="card-flat overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
                  <th className="px-4 py-2 text-left font-medium">Line</th>
                  <th className="px-4 py-2 text-left font-medium">Basis</th>
                  <th className="px-4 py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, basis, amount, strong]) => (
                  <tr key={label} className={`border-t border-slate-100 ${strong ? "bg-accentTint/50 font-semibold" : ""}`}>
                    <td className="px-4 py-2 text-ink">{label}</td>
                    <td className="px-4 py-2 text-charcoal/60">{basis}</td>
                    <td className="px-4 py-2 text-right font-mono whitespace-nowrap">{amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {perExtraDay > 0 && (
        <div className="mb-8">
          <InsightBanner message={`Each extra day you serve cuts the recovery by up to ${formatINR(perExtraDay)}.`} />
        </div>
      )}
      <div className="callout-warn mb-12">
        Leave adjustment against notice is company policy, not a right. Some employers do not allow it, and some can refuse a buyout altogether.
      </div>

      <h2 className="text-xl mb-1">30 days of notice by monthly salary</h2>
      <p className="text-sm text-charcoal/60 mb-4">30-day month, Basic at 50% of gross, no leave offset. Gross-up assumes annual pay of 12 times the monthly figure.</p>
      <div className="card-flat overflow-x-auto mb-20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">Monthly gross</th>
              <th className="px-4 py-2 text-right font-medium">On gross</th>
              <th className="px-4 py-2 text-right font-medium">On Basic</th>
              <th className="px-4 py-2 text-right font-medium">Gross-up (on gross)</th>
            </tr>
          </thead>
          <tbody>
            {[60000, 100000, 150000, 250000].map((m) => (
              <tr key={m} className="border-t border-slate-100 font-mono">
                <td className="px-4 py-2">{formatINR(m)}</td>
                <td className="px-4 py-2 text-right">{formatINR(m)}</td>
                <td className="px-4 py-2 text-right">{formatINR(m / 2)}</td>
                <td className="px-4 py-2 text-right text-ink">{formatINR(grossUp(m, "auto", m * 12))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "recovery",
              label: "How recovery works",
              content: (
                <>
                  <p>If you leave before the notice period ends, most contracts let the employer recover pay for the days not served. The contract says whether it is on gross or Basic, and how many days make a month.</p>
                  <FormulaBox>Recovery = days not served × (monthly pay ÷ days in a month) − leave adjusted</FormulaBox>
                </>
              ),
            },
            {
              id: "tax",
              label: "Tax treatment",
              content: (
                <>
                  <p>Form 16 often shows your full salary even though the recovery was taken out of it. Income Tax Appellate Tribunal rulings, such as Nandinho Rebello (Ahmedabad, 2017), taxed only the salary actually received. That is a tribunal view, so take advice before claiming it in your return.</p>
                  <p>A buyout paid to you by a new employer is salary and is taxed. That is why the reimbursement has to be more than the amount you pay.</p>
                </>
              ),
            },
            {
              id: "settlement",
              label: "Full and final",
              content: <p>The recovery is normally netted against your last salary, leave encashment and other dues. Get the working in writing and check the leave balance used.</p>,
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            { question: "Is buyout recovery calculated on Basic or gross salary?", answer: "Whatever your appointment letter or separation policy says. There is no single statutory rule, so check the clause before you resign." },
            { question: "Can earned leave reduce the buyout?", answer: "Only if company policy allows it. Some employers adjust leave against notice days, others pay leave separately or not at all for leave above a cap." },
            { question: "Why is the reimbursement higher than what I pay?", answer: "The new employer's payment is taxed as salary. Grossing it up means the amount left after tax equals the recovery." },
            { question: "Is GST charged on notice pay recovery?", answer: "CBIC Circular 178/10/2022-GST says notice pay recovered by an employer is not a taxable supply, so GST should not be added." },
          ]}
        />
      </div>

      <RelatedTools currentSlug="notice-period-buyout-calculator" />
    </div>
  );
}
