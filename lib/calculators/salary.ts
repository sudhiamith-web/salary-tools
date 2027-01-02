import { slabSurcharge } from "@/lib/calculators/surcharge";

// Core salary & tax calculation logic, shared across calculators.
// New-regime slabs verified for FY 2026-27 (AY 2027-28) — unchanged from
// FY 2025-26 per Union Budget 2026 (no slab changes announced).
// Source-checked Aug 2026. Re-verify at the start of each new financial
// year (Budget is usually presented early February).

export const NEW_REGIME_SLABS_FY2026_27 = [
  { upTo: 400000, rate: 0 },
  { upTo: 800000, rate: 0.05 },
  { upTo: 1200000, rate: 0.1 },
  { upTo: 1600000, rate: 0.15 },
  { upTo: 2000000, rate: 0.2 },
  { upTo: 2400000, rate: 0.25 },
  { upTo: Infinity, rate: 0.3 },
];

export const STANDARD_DEDUCTION_SALARIED = 75000;
export const SECTION_87A_REBATE_CAP = 60000;
export const SECTION_87A_INCOME_LIMIT = 1200000;
export const CESS_RATE = 0.04;

export function computeSlabTax(taxableIncome: number): number {
  let tax = 0;
  let lastCap = 0;
  for (const slab of NEW_REGIME_SLABS_FY2026_27) {
    if (taxableIncome <= lastCap) break;
    const taxableInSlab = Math.min(taxableIncome, slab.upTo) - lastCap;
    tax += taxableInSlab * slab.rate;
    lastCap = slab.upTo;
  }
  return tax;
}

/** The standard deduction is for salary; pass 0 for business or professional income. */
export function computeNewRegimeTax(
  grossAnnualIncome: number,
  standardDeduction: number = STANDARD_DEDUCTION_SALARIED
): {
  taxableIncome: number;
  slabTax: number;
  rebate: number;
  taxAfterRebate: number;
  surcharge: number;
  cess: number;
  totalTax: number;
} {
  const taxableIncome = Math.max(0, grossAnnualIncome - standardDeduction);
  const slabTax = computeSlabTax(taxableIncome);
  // Above the rebate limit, marginal relief applies: tax before cess can't
  // exceed the income above the limit. It is reported as part of `rebate`.
  const rebate =
    taxableIncome <= SECTION_87A_INCOME_LIMIT
      ? Math.min(slabTax, SECTION_87A_REBATE_CAP)
      : Math.max(0, slabTax - (taxableIncome - SECTION_87A_INCOME_LIMIT));
  const taxAfterRebate = Math.max(0, slabTax - rebate);
  // No rebate applies at surcharge levels, so plain slab tax is the base.
  const surcharge = slabSurcharge(taxableIncome, "new", computeSlabTax);
  const cess = (taxAfterRebate + surcharge) * CESS_RATE;
  const totalTax = taxAfterRebate + surcharge + cess;
  return { taxableIncome, slabTax, rebate, taxAfterRebate, surcharge, cess, totalTax };
}

export interface InHandSalaryInput {
  annualCTC: number;
  basicPercentOfCTC: number;
  employerPFRate: number;
  professionalTaxAnnual: number;
}

export interface InHandSalaryResult {
  annualCTC: number;
  basicAnnual: number;
  employerPFAnnual: number;
  employeePFAnnual: number;
  grossAnnualIncome: number;
  incomeTax: ReturnType<typeof computeNewRegimeTax>;
  professionalTaxAnnual: number;
  netAnnualInHand: number;
  netMonthlyInHand: number;
}

export function computeInHandSalary(input: InHandSalaryInput): InHandSalaryResult {
  const basicAnnual = input.annualCTC * (input.basicPercentOfCTC / 100);
  const employerPFAnnual = basicAnnual * (input.employerPFRate / 100);
  const employeePFAnnual = employerPFAnnual;

  const grossAnnualIncome = input.annualCTC - employerPFAnnual;
  const incomeTax = computeNewRegimeTax(grossAnnualIncome);

  const netAnnualInHand =
    grossAnnualIncome - employeePFAnnual - incomeTax.totalTax - input.professionalTaxAnnual;

  return {
    annualCTC: input.annualCTC,
    basicAnnual,
    employerPFAnnual,
    employeePFAnnual,
    grossAnnualIncome,
    incomeTax,
    professionalTaxAnnual: input.professionalTaxAnnual,
    netAnnualInHand,
    netMonthlyInHand: netAnnualInHand / 12,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
