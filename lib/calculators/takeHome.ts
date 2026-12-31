// CTC to take-home: the one engine behind the In-Hand Salary Calculator and
// the /salary-breakup pages. Tax (slabs, 87A, surcharge, marginal relief,
// cess) comes from lib/calculators/incomeTax.ts (Tax Year 2026-27).
// PF ceiling ₹25,000 a month from 17 Sep 2026 (S.O. 5109(E)).
//
// Simplifications: CTC has no variable pay, insurance or other benefits;
// employer PF is inside CTC and matches the employee's 12% (EPS split and
// admin charges ignored); age under 60.

import { computeTax, type Regime, type TaxBreakdown } from "@/lib/calculators/incomeTax";
import { STANDARD_DEDUCTION_SALARIED } from "@/lib/calculators/salary";
import { OLD_REGIME_STANDARD_DEDUCTION, SECTION_80C_LIMIT } from "@/lib/calculators/oldRegime";
import { NEW_EPF_WAGE_CEILING } from "@/lib/calculators/epfWageCeiling";

export type { Regime };
export type PfMode = "full" | "cap";

export const PF_RATE = 0.12;
export const GRATUITY_RATE = 0.0481;

export interface TakeHomeInput {
  ctc: number;
  basicPercent: number;
  pfMode: PfMode;
  gratuityInCtc: boolean;
  professionalTax: number; // a year
  regime: Regime;
  other80C: number; // old regime only, on top of employee PF
  otherDeductions: number; // old regime only: HRA, 80D, home loan interest
}

export const DEFAULT_TAKE_HOME: Omit<TakeHomeInput, "ctc"> = {
  basicPercent: 50,
  pfMode: "full",
  gratuityInCtc: true,
  professionalTax: 2500,
  regime: "new",
  other80C: 0,
  otherDeductions: 0,
};

export interface TakeHomeResult {
  ctc: number;
  basic: number;
  employerPf: number;
  employeePf: number;
  gratuity: number;
  gross: number; // taxable salary paid out, before deductions
  standardDeduction: number;
  otherOldDeductions: number; // PT, 80C and others; 0 in the new regime
  taxableIncome: number;
  tax: TaxBreakdown;
  professionalTax: number;
  annualInHand: number;
  monthlyInHand: number;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

function taxOn(taxable: number, regime: Regime): TaxBreakdown {
  return computeTax({ slab: taxable, dividend: 0, equityStcg: 0, equityLtcg: 0, otherLtcg: 0, indexedLtcg: 0 }, regime);
}

export function computeTakeHome(input: TakeHomeInput): TakeHomeResult {
  const ctc = pos(input.ctc);
  const basic = (ctc * pos(input.basicPercent)) / 100;
  const pfWage = input.pfMode === "cap" ? Math.min(basic, NEW_EPF_WAGE_CEILING * 12) : basic;
  const employerPf = pfWage * PF_RATE;
  const employeePf = employerPf;
  const gratuity = input.gratuityInCtc ? basic * GRATUITY_RATE : 0;
  const gross = Math.max(0, ctc - employerPf - gratuity);
  const professionalTax = gross > 0 ? pos(input.professionalTax) : 0;

  const old = input.regime === "old";
  const standardDeduction = old ? OLD_REGIME_STANDARD_DEDUCTION : STANDARD_DEDUCTION_SALARIED;
  const otherOldDeductions = old
    ? professionalTax + Math.min(SECTION_80C_LIMIT, employeePf + pos(input.other80C)) + pos(input.otherDeductions)
    : 0;
  const taxableIncome = Math.max(0, gross - standardDeduction - otherOldDeductions);
  const tax = taxOn(taxableIncome, input.regime);
  const annualInHand = Math.max(0, gross - employeePf - tax.total - professionalTax);

  return {
    ctc, basic, employerPf, employeePf, gratuity, gross, standardDeduction,
    otherOldDeductions, taxableIncome, tax, professionalTax, annualInHand,
    monthlyInHand: annualInHand / 12,
  };
}

/**
 * Total old-regime deductions (80C including PF, 80D, HRA, home loan interest;
 * not the standard deduction or professional tax) at which the old regime's
 * tax is no higher than the new regime's. Rounded up to ₹100.
 */
export function breakEvenDeductions(input: TakeHomeInput): number {
  const newTax = computeTakeHome({ ...input, regime: "new" }).tax.total;
  const r = computeTakeHome({ ...input, regime: "old" });
  const oldTax = (d: number) => taxOn(Math.max(0, r.gross - OLD_REGIME_STANDARD_DEDUCTION - r.professionalTax - d), "old").total;
  if (oldTax(0) <= newTax) return 0;
  let lo = 0;
  let hi = Math.ceil(r.gross / 100); // in hundreds
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (oldTax(mid * 100) <= newTax) hi = mid;
    else lo = mid;
  }
  return hi * 100;
}
