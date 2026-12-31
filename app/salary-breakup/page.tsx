import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import BreakupTable from "@/components/salary/BreakupTable";
import { formatINR } from "@/lib/calculators/salary";
import { computeTakeHome } from "@/lib/calculators/takeHome";
import { ASSUMPTION_TEXT, BASE_URL, LAST_VERIFIED, MILESTONES_LPA, TAX_YEAR, inputFor, labelFor, slugFor } from "@/lib/salaryBreakup";

const title = `CTC to In-Hand Salary: 5 LPA to 1 Crore (${TAX_YEAR})`;
const description = "Monthly take-home and annual income tax for common CTC levels under the new tax regime, with a full breakup for each.";
const url = `${BASE_URL}/salary-breakup`;

export const metadata: Metadata = { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website" } };

export default function SalaryBreakupHub() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Salary breakup" }]} />
      <h1 className="text-3xl mb-2">CTC to in-hand salary</h1>
      <p className="text-xs text-charcoal/50 mb-4">{TAX_YEAR} · New tax regime · Figures checked {LAST_VERIFIED}</p>
      <p className="text-charcoal/60 mb-8 max-w-2xl">{ASSUMPTION_TEXT}</p>
      <div className="max-w-2xl">
        <BreakupTable
          caption="Monthly in-hand salary by CTC"
          head={["Annual CTC", "Monthly in-hand", "Income tax a year"]}
          rows={MILESTONES_LPA.map((lpa) => {
            const r = computeTakeHome(inputFor(lpa * 100000));
            return [
              <Link key={lpa} href={`/salary-breakup/${slugFor(lpa)}`} className="text-accent underline">{labelFor(lpa)}</Link>,
              formatINR(r.monthlyInHand),
              formatINR(r.tax.total),
            ];
          })}
        />
        <p className="text-sm text-charcoal/70 mt-4">
          For another amount, use the <Link href="/tools/in-hand-salary-calculator" className="text-accent underline">In-Hand Salary Calculator</Link>.
        </p>
      </div>
    </div>
  );
}
