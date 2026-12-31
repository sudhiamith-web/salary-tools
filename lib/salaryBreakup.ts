// The /salary-breakup pages. Every figure comes from the take-home engine.
import { breakEvenDeductions, computeTakeHome, DEFAULT_TAKE_HOME, type TakeHomeInput } from "@/lib/calculators/takeHome";
import { computeSlabTax, formatINR, SECTION_87A_INCOME_LIMIT } from "@/lib/calculators/salary";
import { SECTION_80C_LIMIT } from "@/lib/calculators/oldRegime";
import { smallestMeeting } from "@/lib/calculators/solve";

export const BASE_URL = "https://salary-tools.com";
export const TAX_YEAR = "FY 2026-27";
export const LAST_VERIFIED = "31 December 2026";

export const MILESTONES_LPA = [5, 6, 8, 10, 12, 13, 15, 18, 20, 25, 30, 40, 50, 75, 100];

export const slugFor = (lpa: number) => `${lpa}-lpa-in-hand`;
export const lpaFromSlug = (slug: string) => MILESTONES_LPA.find((l) => slugFor(l) === slug);
export const labelFor = (lpa: number) => (lpa === 100 ? "₹1 Crore" : `₹${lpa} LPA`);

export const inputFor = (ctc: number, over: Partial<TakeHomeInput> = {}): TakeHomeInput => ({ ...DEFAULT_TAKE_HOME, ...over, ctc });

export const ASSUMPTION_TEXT =
  "Basic pay is 50% of CTC, PF is 12% of full basic, employer PF and gratuity sit inside CTC, professional tax is ₹2,500 a year, and there is no variable pay.";

const lakh = (n: number) => `₹${(n / 100000).toFixed(2)} lakh`;

/** CTC at which new-regime income tax first becomes payable, under the default structure. */
export function zeroTaxCtcLimit(): number {
  return smallestMeeting((ctc) => (computeTakeHome(inputFor(ctc)).tax.total > 0 ? 1 : 0), 1, 500000, 3000000);
}

/** The paragraph that is specific to this salary's place in the tax slabs. */
export function salaryNote(ctc: number): { title: string; text: string } {
  const r = computeTakeHome(inputFor(ctc));
  const extra = computeTakeHome(inputFor(ctc + 100000)).monthlyInHand - r.monthlyInHand;
  const raise = `A ₹1 lakh higher CTC would add about ${formatINR(extra)} a month.`;
  const limit = zeroTaxCtcLimit();

  if (r.tax.total === 0) {
    return {
      title: "No income tax at this salary",
      text: `Taxable income is ${formatINR(r.taxableIncome)}, within the ₹12 lakh limit for the Section 87A rebate. With this salary structure, tax starts once CTC passes about ${lakh(limit)}, which is ${lakh(limit - ctc)} above this.`,
    };
  }
  if (computeSlabTax(r.taxableIncome) > r.taxableIncome - SECTION_87A_INCOME_LIMIT) {
    return {
      title: "Marginal relief applies",
      text: `Taxable income is just over ₹12 lakh, so tax before cess is limited to the amount above ₹12 lakh. Until the relief runs out, most of each extra rupee of salary goes to tax. ${raise}`,
    };
  }
  if (r.tax.surcharge > 0) {
    return {
      title: "Surcharge applies",
      text: `Taxable income is above ₹50 lakh, so a surcharge is added to income tax. Here it is ${formatINR(r.tax.surcharge)} a year before cess. ${raise}`,
    };
  }
  return {
    title: "What a raise is worth here",
    text: `Income tax takes ${((r.tax.total / r.gross) * 100).toFixed(1)}% of gross salary at this level. ${raise}`,
  };
}

export function breakdownFor(lpa: number) {
  const ctc = lpa * 100000;
  const main = computeTakeHome(inputFor(ctc));
  const capped = computeTakeHome(inputFor(ctc, { pfMode: "cap" }));
  const old = computeTakeHome(inputFor(ctc, { regime: "old" }));
  const breakEven = breakEvenDeductions(inputFor(ctc));
  const pfIn80C = Math.min(SECTION_80C_LIMIT, main.employeePf);
  const structures = (
    [
      ["50% basic, full PF, gratuity in CTC (used above)", {}],
      ["50% basic, capped PF, gratuity in CTC", { pfMode: "cap" }],
      ["40% basic, full PF, gratuity in CTC", { basicPercent: 40 }],
      ["40% basic, capped PF, gratuity in CTC", { basicPercent: 40, pfMode: "cap" }],
      ["40% basic, full PF, no gratuity in CTC", { basicPercent: 40, gratuityInCtc: false }],
    ] as [string, Partial<TakeHomeInput>][]
  ).map(([label, over]) => ({ label, monthly: computeTakeHome(inputFor(ctc, over)).monthlyInHand }));

  return { ctc, main, capped, old, breakEven, pfIn80C, structures, note: salaryNote(ctc) };
}

/** Up to two milestones on each side. */
export function neighbours(lpa: number): number[] {
  const i = MILESTONES_LPA.indexOf(lpa);
  return MILESTONES_LPA.slice(Math.max(0, i - 2), i + 3).filter((l) => l !== lpa);
}
