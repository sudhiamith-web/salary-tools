import Link from "next/link";
import ArticleWithTOC, { FormulaBox } from "@/components/ArticleWithTOC";
import FAQAccordion from "@/components/FAQAccordion";
import RelatedTools from "@/components/RelatedTools";
import Breadcrumb from "@/components/Breadcrumb";
import InHandCalculator from "@/components/salary/InHandCalculator";
import { toolMetadata } from "@/lib/toolMetadata";

export const metadata = toolMetadata("in-hand-salary-calculator");

export default function InHandSalaryCalculatorPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/" }, { label: "In-Hand Salary Calculator" }]} />
      <h1 className="text-3xl mb-2">In-Hand Salary Calculator</h1>
      <p className="text-charcoal/60 mb-10 max-w-xl">
        Estimate your monthly take-home from your annual CTC for FY 2026-27,
        under either tax regime. Adjust the assumptions below to match your
        own offer letter.
      </p>

      <InHandCalculator />

      <p className="text-sm text-charcoal/70 mb-20">
        Looking for a common figure? See the{" "}
        <Link href="/salary-breakup" className="text-accent underline">CTC to in-hand breakups from 5 LPA to 1 Crore</Link>.
      </p>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "why-less-than-ctc",
              label: "Why take-home is less than CTC ÷ 12",
              content: (
                <>
                  <p>
                    CTC (Cost to Company) is what your employer spends on
                    you annually — it isn&apos;t what lands in your bank
                    account each month. Three things typically sit between
                    the two:
                  </p>
                  <FormulaBox>
                    Take-home = CTC − Employer PF − Gratuity − Employee PF − Income tax − Professional tax
                  </FormulaBox>
                  <p>
                    Employer PF is a real cost to your employer, but it
                    goes directly into your provident fund account, not
                    your salary account — so while it&apos;s part of your
                    CTC, it never appears as take-home pay.
                  </p>
                </>
              ),
            },
            {
              id: "basic-percentage",
              label: "Why the Basic percentage matters",
              content: (
                <p>
                  The proportion of your CTC that&apos;s Basic salary
                  matters more than people expect — a higher Basic
                  percentage means higher PF contributions (which reduce
                  take-home now but build retirement savings) and can also
                  change your HRA exemption eligibility if you&apos;re on
                  the old tax regime.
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
              question: "Why is my in-hand salary so much less than my CTC?",
              answer:
                "CTC includes employer contributions (like employer PF and sometimes gratuity accrual) that never reach your bank account, plus deductions like employee PF, income tax, and professional tax. Take-home is what's left after all of that.",
            },
            {
              question: "Does this calculator use the old or new tax regime?",
              answer:
                "Both. It starts on the new regime, which is the default for salaried employees, and you can switch to the old regime and enter your deductions.",
            },
            {
              question: "What's a typical Basic salary percentage of CTC?",
              answer:
                "Most companies structure Basic salary between 35% and 50% of CTC. A higher Basic increases your PF contribution (both employee and employer sides) and, under the old regime, can also increase your HRA exemption ceiling.",
            },
            {
              question: "Is professional tax the same across India?",
              answer:
                "No. Professional tax is levied by state governments and some, such as Delhi, do not levy it at all. The law caps it at ₹2,500 a year, which is the default here; check your state's slab.",
            },
          ]}
        />
      </div>

      <RelatedTools currentSlug="in-hand-salary-calculator" />
    </div>
  );
}
