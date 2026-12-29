// HRA exemption under Section 10(13A) of the Income Tax Act.
// Applies ONLY under the OLD tax regime — the new regime does not allow
// this exemption at all (salary is taxed on gross, no HRA carve-out).
//
// Exemption = LEAST of:
//   1. Actual HRA received
//   2. Rent paid minus 10% of basic salary
//   3. 50% of basic salary (metro cities) or 40% of basic salary (non-metro)
//
// 50% cities from Tax Year 2026-27 (Income-tax Rules, 2026): Delhi, Mumbai,
// Kolkata, Chennai, Bengaluru, Hyderabad, Pune, Ahmedabad.
// All other cities/towns get the 40% limit.
// The city list changed in 2026, so re-check it when the Rules are amended.

export interface HRAInput {
  basicAnnual: number;
  hraReceivedAnnual: number;
  rentPaidAnnual: number;
  isMetro: boolean;
}

export interface HRAResult {
  basicAnnual: number;
  hraReceivedAnnual: number;
  rentPaidAnnual: number;
  isMetro: boolean;
  tenPercentOfBasic: number;
  rentMinusTenPercent: number;
  metroLimit: number; // 50% or 40% of basic, depending on city
  exemptAnnual: number; // least of the three conditions, floored at 0
  taxableHRAAnnual: number; // the portion NOT exempt — still taxed as salary
}

export function computeHRAExemption(input: HRAInput): HRAResult {
  const tenPercentOfBasic = input.basicAnnual * 0.1;
  const rentMinusTenPercent = Math.max(0, input.rentPaidAnnual - tenPercentOfBasic);
  const metroLimit = input.basicAnnual * (input.isMetro ? 0.5 : 0.4);

  const exemptAnnual = Math.max(
    0,
    Math.min(input.hraReceivedAnnual, rentMinusTenPercent, metroLimit)
  );
  const taxableHRAAnnual = Math.max(0, input.hraReceivedAnnual - exemptAnnual);

  return {
    basicAnnual: input.basicAnnual,
    hraReceivedAnnual: input.hraReceivedAnnual,
    rentPaidAnnual: input.rentPaidAnnual,
    isMetro: input.isMetro,
    tenPercentOfBasic,
    rentMinusTenPercent,
    metroLimit,
    exemptAnnual,
    taxableHRAAnnual,
  };
}
