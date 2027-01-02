"use client";

import { useMemo, useState } from "react";
import { formatINR, STANDARD_DEDUCTION_SALARIED } from "@/lib/calculators/salary";
import { computeTax } from "@/lib/calculators/incomeTax";
import Badge from "@/components/Badge";
import { LTCG_EXEMPTION } from "@/lib/calculators/capitalGains";
import { FormulaBox } from "@/components/ToolArticle";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import FAQAccordion from "@/components/FAQAccordion";
import RelatedTools from "@/components/RelatedTools";
import Breadcrumb from "@/components/Breadcrumb";
import SliderField from "@/components/SliderField";
import InsightBanner from "@/components/InsightBanner";

export default function SalaryCapitalGainsCalculatorPage() {
  const [salaryIncome, setSalaryIncome] = useState(1500000);
  const [ltcgGain, setLtcgGain] = useState(200000);
  const [stcgGain, setStcgGain] = useState(50000);

  // One computation for the whole year: surcharge depends on total income,
  // and is capped at 15% on the capital gains part.
  const tax = useMemo(
    () =>
      computeTax(
        {
          slab: Math.max(0, salaryIncome - STANDARD_DEDUCTION_SALARIED),
          dividend: 0,
          equityStcg: stcgGain,
          equityLtcg: ltcgGain,
          otherLtcg: 0,
          indexedLtcg: 0,
        },
        "new"
      ),
    [salaryIncome, ltcgGain, stcgGain]
  );

  const totalTax = tax.total;
  const totalIncome = salaryIncome + ltcgGain + stcgGain;

  const insight = useMemo(() => {
    const headroom = LTCG_EXEMPTION - ltcgGain;
    return headroom > 0 ? { headroom } : null;
  }, [ltcgGain]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/" }, { label: "Salary + Capital Gains Tax Calculator" }]} />
      <h1 className="text-3xl mb-2">Salary + Capital Gains Tax Calculator</h1>
      <p className="text-charcoal/60 mb-4 max-w-xl">
        See your combined tax liability when you have both salary income
        and capital gains from equity in the same year — each is taxed
        under its own rules, not blended together.
      </p>
      <div className="callout-warn mb-10 max-w-xl">
        This combines salary tax with equity LTCG/STCG specifically. If
        you also have business or professional income, you'd typically
        need ITR-3 rather than ITR-2 — check which form applies to your
        full income picture before filing.
      </div>

      <div className="grid lg:grid-cols-[1fr_420px] gap-10 mb-20">
        <div className="space-y-6 max-w-md">
          <SliderField label="Annual salary income (gross)" value={salaryIncome} onChange={setSalaryIncome} suffix="₹ / year" min={0} max={5000000} step={50000} />
          <SliderField label="Equity LTCG (long-term gain)" value={ltcgGain} onChange={setLtcgGain} suffix="₹ / year" min={0} max={2000000} step={10000} />
          <SliderField label="Equity STCG (short-term gain)" value={stcgGain} onChange={setStcgGain} suffix="₹ / year" min={0} max={1000000} step={5000} />
          <p className="text-xs text-charcoal/50 pt-2">
            Assumes the new tax regime for salary. Capital gains rates
            (12.5% LTCG, 20% STCG) are fixed regardless of regime choice.
          </p>
        </div>

        <div className="space-y-4">
          <div className="hero-box">
            <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">
              Total tax across all income
            </p>
            <h3 className="font-display text-3xl text-ink">{formatINR(totalTax)}</h3>
            <p className="text-xs text-charcoal/60 mt-1">
              {((totalTax / Math.max(1, totalIncome)) * 100).toFixed(1)}% effective rate on {formatINR(totalIncome)} total income
            </p>
          </div>

          <div className="card px-6 py-5">
            <div className="mb-1">
              <Badge>Salary (slab rates)</Badge>
            </div>
            <div className="ledger-row">
              <span className="label">Tax on salary</span>
              <span className="fill" />
              <span className="value">{formatINR(tax.slabTax)}</span>
            </div>

            <div className="mt-3 mb-1">
              <Badge>Equity gains (LTCG 12.5%, STCG 20%)</Badge>
            </div>
            <div className="ledger-row">
              <span className="label">Tax on capital gains</span>
              <span className="fill" />
              <span className="value">{formatINR(tax.gainsTax)}</span>
            </div>

            <div className="mt-3 mb-1">
              <Badge>Added to both</Badge>
            </div>
            <div className="ledger-row">
              <span className="label">Surcharge and 4% cess</span>
              <span className="fill" />
              <span className="value">{formatINR(tax.surcharge + tax.cess)}</span>
            </div>

            <div className="border-t border-slate-200 mt-3 pt-3">
              <div className="ledger-row">
                <span className="label font-semibold text-ink">Combined total tax</span>
                <span className="fill" />
                <span className="value">{formatINR(totalTax)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {insight && (
        <div className="mb-10 max-w-2xl">
          <InsightBanner
            message={`You have ₹${Math.round(insight.headroom).toLocaleString("en-IN")} of LTCG exemption headroom left this year`}
          />
        </div>
      )}

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "how-they-combine",
              label: "How the two income streams combine",
              content: (
                <>
                  <p>
                    A common misconception is that capital gains get added
                    to your total income and pushed through the same
                    progressive slabs as salary. They don&apos;t — equity
                    capital gains are taxed at their own fixed rates,
                    entirely separate from your slab-based salary tax:
                  </p>
                  <FormulaBox>
                    Total tax = (slab tax on salary + 12.5% on LTCG above ₹1.25 lakh + 20% on STCG + surcharge) × 1.04
                  </FormulaBox>
                  <p>
                    A large capital gain does not move your salary into a
                    higher slab. It does count towards total income, which
                    decides the Section 87A rebate and whether a surcharge
                    applies to your tax, including the tax on salary.
                  </p>
                </>
              ),
            },
            {
              id: "where-they-interact",
              label: "Where they do interact",
              content: (
                <p>
                  The main place they do interact: the LTCG exemption
                  threshold (₹1,25,000) and the Section 87A rebate
                  calculations use total income in specific ways, which is
                  why it&apos;s worth running your actual numbers rather
                  than assuming they&apos;re purely additive.
                </p>
              ),
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-2xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            {
              question: "Which ITR form do I need with salary and capital gains?",
              answer:
                "Typically ITR-2, if you have salary and capital gains but no business or professional income. ITR-3 is for those who also have business or professional income (including presumptive income under 44AD/44ADA). Check your full income picture, not just this combination, before choosing.",
            },
            {
              question: "Do capital gains affect my Section 87A rebate eligibility?",
              answer:
                "The rebate calculation is based on total taxable income, and there are specific rules about which income types the rebate can apply against — equity capital gains under Section 111A/112A have restrictions on 87A rebate eligibility in some cases. This is a genuinely detailed area; verify your specific scenario with a tax professional or the latest ITR utility rather than assuming.",
            },
            {
              question: "Does the old vs new regime choice affect my capital gains tax?",
              answer:
                "No — the 12.5% LTCG and 20% STCG rates on equity are fixed regardless of which regime you choose for your salary income. The regime choice only affects how your salary portion is taxed.",
            },
          ]}
        />
      </div>

      <RelatedTools currentSlug="salary-capital-gains-calculator" />
    </div>
  );
}
