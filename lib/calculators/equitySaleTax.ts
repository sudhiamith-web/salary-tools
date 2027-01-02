// Extra tax a share sale adds on top of other (salary) income, new regime.
// Covers surcharge (capped at 15% on long-term and listed short-term gains),
// marginal relief, rebate and cess through incomeTax.ts.

import { computeTax, type Income } from "@/lib/calculators/incomeTax";
import { STANDARD_DEDUCTION_SALARIED } from "@/lib/calculators/salary";

export type Gain = Partial<Pick<Income, "slab" | "equityStcg" | "equityLtcg" | "otherLtcg">>;

export function extraTaxOnGain(otherSalaryIncome: number, gain: Gain): number {
  const income = (add: Gain): Income => ({
    slab: Math.max(0, otherSalaryIncome + (add.slab ?? 0) - STANDARD_DEDUCTION_SALARIED),
    dividend: 0,
    equityStcg: add.equityStcg ?? 0,
    equityLtcg: add.equityLtcg ?? 0,
    otherLtcg: add.otherLtcg ?? 0,
    indexedLtcg: 0,
  });
  return Math.max(0, computeTax(income(gain), "new").total - computeTax(income({}), "new").total);
}
