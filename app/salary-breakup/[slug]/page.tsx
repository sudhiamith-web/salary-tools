import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumb from "@/components/Breadcrumb";
import InsightBanner from "@/components/InsightBanner";
import RelatedTools from "@/components/RelatedTools";
import { PayslipLedger } from "@/components/PayslipCard";
import BreakupTable from "@/components/salary/BreakupTable";
import InHandCalculator from "@/components/salary/InHandCalculator";
import { formatINR } from "@/lib/calculators/salary";
import {
  ASSUMPTION_TEXT, BASE_URL, LAST_VERIFIED, MILESTONES_LPA, TAX_YEAR,
  breakdownFor, labelFor, lpaFromSlug, neighbours, slugFor,
} from "@/lib/salaryBreakup";

type Props = { params: { slug: string } };

// Only the milestone pages exist; any other amount is a 404.
export const dynamicParams = false;
export const generateStaticParams = () => MILESTONES_LPA.map((lpa) => ({ slug: slugFor(lpa) }));

export function generateMetadata({ params }: Props): Metadata {
  const lpa = lpaFromSlug(params.slug);
  if (!lpa) return {};
  const { main } = breakdownFor(lpa);
  const title = `${labelFor(lpa)} In-Hand Salary: ${formatINR(main.monthlyInHand)} a Month (${TAX_YEAR})`;
  const description = `${labelFor(lpa)} CTC take-home under the new tax regime: payslip breakup, full vs capped PF, and old vs new regime. Assumes 50% basic.`;
  const url = `${BASE_URL}/salary-breakup/${params.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website" } };
}

export default function SalaryBreakupPage({ params }: Props) {
  const lpa = lpaFromSlug(params.slug);
  if (!lpa) notFound();
  const { ctc, main, capped, old, breakEven, pfIn80C, structures, note } = breakdownFor(lpa);
  const label = labelFor(lpa);
  const extraNeeded = Math.max(0, breakEven - pfIn80C);
  const money = formatINR;

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Salary breakup", href: "/salary-breakup" }, { label: `${label} in-hand` }]} />
      <h1 className="text-3xl mb-2">{label} CTC: in-hand salary per month</h1>
      <p className="text-xs text-charcoal/50 mb-6">{TAX_YEAR} · Figures checked {LAST_VERIFIED}</p>

      <div className="hero-box max-w-2xl mb-10">
        <p className="text-ink">
          A {label} CTC is about <strong className="font-display text-2xl">{money(main.monthlyInHand)}</strong> a month in hand under the new tax regime.
        </p>
        <p className="text-xs text-charcoal/60 mt-2">{ASSUMPTION_TEXT}</p>
      </div>

      <div className="max-w-2xl space-y-12 mb-20">
        <section>
          <h2 className="text-2xl mb-4">Payslip breakup</h2>
          <PayslipLedger result={main} />
        </section>

        <section>
          <h2 className="text-2xl mb-3">{note.title}</h2>
          <InsightBanner message={note.text} />
        </section>

        <section>
          <h2 className="text-2xl mb-4">Full PF vs capped PF</h2>
          <BreakupTable
            caption={`Full and capped PF at ${label}`}
            head={["", "12% of full basic", "Capped at ₹25,000 wage"]}
            rows={[
              ["Monthly in-hand", money(main.monthlyInHand), money(capped.monthlyInHand)],
              ["Your PF a year", money(main.employeePf), money(capped.employeePf)],
              ["Total into PF a year (yours + employer)", money(main.employeePf + main.employerPf), money(capped.employeePf + capped.employerPf)],
              ["Income tax a year", money(main.tax.total), money(capped.tax.total)],
            ]}
          />
          <p className="text-xs text-charcoal/50 mt-2">Capping is only possible if your employer offers it. The ₹25,000 ceiling applies from 17 September 2026; figures are for a full year at that rate.</p>
        </section>

        <section>
          <h2 className="text-2xl mb-4">New vs old tax regime</h2>
          <BreakupTable
            caption={`New and old regime at ${label}`}
            head={["", "New regime", "Old regime"]}
            rows={[
              ["Taxable income", money(main.taxableIncome), money(old.taxableIncome)],
              ["Income tax a year", money(main.tax.total), money(old.tax.total)],
              ["Monthly in-hand", money(main.monthlyInHand), money(old.monthlyInHand)],
            ]}
          />
          <p className="text-sm text-charcoal/70 mt-3">
            The old regime column counts only your PF under 80C.{" "}
            {extraNeeded === 0
              ? "With that alone, the old regime costs no more than the new."
              : `For the old regime to cost no more than the new, total deductions need to reach about ${money(breakEven)}: ${money(extraNeeded)} on top of the PF, from other 80C investments, HRA, 80D or home loan interest. 80C itself stops at ₹1,50,000.`}
          </p>
        </section>

        <section>
          <h2 className="text-2xl mb-4">Why your figure may differ</h2>
          <BreakupTable
            caption={`Monthly in-hand at ${label} under different salary structures`}
            head={["Salary structure (new regime)", "Monthly in-hand"]}
            rows={structures.map((s) => [s.label, money(s.monthly)])}
          />
          <p className="text-xs text-charcoal/50 mt-2">
            Under the new regime a metro or non-metro posting does not change tax. Professional tax does vary by state; Delhi, Haryana and UP levy none.
          </p>
        </section>
      </div>

      <section className="mb-12">
        <h2 className="text-2xl mb-2">Adjust it to your offer letter</h2>
        <p className="text-sm text-charcoal/60 mb-6">Pre-filled with a {label} CTC.</p>
        <InHandCalculator initialCtc={ctc} showProjection={false} />
      </section>

      <nav aria-label="Other salary breakups" className="mb-16">
        <h2 className="text-2xl mb-4">Nearby salaries</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          {neighbours(lpa).map((l) => (
            <Link key={l} href={`/salary-breakup/${slugFor(l)}`} className="card-flat px-4 py-2 text-ink hover:border-accent">{labelFor(l)} in-hand</Link>
          ))}
          <Link href="/salary-breakup" className="px-2 py-2 text-accent underline">All salaries</Link>
        </div>
      </nav>

      <RelatedTools currentSlug="in-hand-salary-calculator" />
    </div>
  );
}
