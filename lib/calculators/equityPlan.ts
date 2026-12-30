// Four-year ESOP / RSU vesting cashflow for an Indian resident.
// Verified 30 Dec 2026, Income-tax Act, 2025.
//
// Stage 1 (ESOP exercise / RSU vest): (FMV − exercise price) is salary.
// Stage 2 (sale): sale price − FMV. Unlisted Indian shares and foreign-listed
// shares are long-term after more than 24 months (12.5%, s.197, no ₹1.25L
// exemption); otherwise taxed at slab rate. Surcharge on long-term gains is
// capped at 15%. Indian LISTED shares follow different rules: not modelled.
//
// Simplifications: each tranche is exercised in its vesting year at one FMV and
// sold at one price; amounts are already in rupees; a loss at sale is shown but
// not set off; "auto" uses the New Regime and the same salary every year.

import { computeTax, LTCG_RATE } from "@/lib/calculators/incomeTax";
import { CESS_RATE, STANDARD_DEDUCTION_SALARIED } from "@/lib/calculators/salary";

export type GrantType = "esop" | "rsu";
export type Holding = "ltcg" | "stcg";

export const MANUAL_SLABS = {
  "15": { label: "15% slab (15.6% with cess)", slab: 0.15, surcharge: 0 },
  "20": { label: "20% slab (20.8%)", slab: 0.2, surcharge: 0 },
  "25": { label: "25% slab (26%)", slab: 0.25, surcharge: 0 },
  "30": { label: "30% slab (31.2%)", slab: 0.3, surcharge: 0 },
  "30s10": { label: "30% + 10% surcharge (34.32%)", slab: 0.3, surcharge: 0.1 },
  "30s15": { label: "30% + 15% surcharge (35.88%)", slab: 0.3, surcharge: 0.15 },
} as const;
export type TaxMode = "auto" | keyof typeof MANUAL_SLABS;

export interface EquityInput {
  type: GrantType;
  units: number;
  strike: number;
  fmv: number;
  salePrice: number;
  vest: number[]; // % per year
  holding: Holding;
  taxMode: TaxMode;
  salary: number; // annual, used when taxMode is "auto"
}

export interface Tranche {
  year: number;
  pct: number;
  units: number;
  gross: number;
  exerciseCost: number;
  perqTax: number;
  cgTax: number;
  net: number;
}

export interface EquityResult {
  tranches: Tranche[];
  units: number;
  gross: number;
  exerciseCost: number;
  perqTax: number;
  cgTax: number;
  net: number;
  upfront: number;
  taxDrag: number; // % of gross
  capitalLoss: number;
  vestTotal: number;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

function taxes(i: EquityInput, perq: number, gain: number): [number, number] {
  if (i.taxMode !== "auto") {
    const m = MANUAL_SLABS[i.taxMode];
    const slabRate = m.slab * (1 + m.surcharge) * (1 + CESS_RATE);
    const ltRate = LTCG_RATE * (1 + Math.min(m.surcharge, 0.15)) * (1 + CESS_RATE);
    return [perq * slabRate, gain * (i.holding === "ltcg" ? ltRate : slabRate)];
  }
  const slab = Math.max(0, pos(i.salary) - STANDARD_DEDUCTION_SALARIED);
  const tax = (extraSlab: number, ltcg: number) =>
    computeTax({ slab: slab + extraSlab, dividend: 0, equityStcg: 0, equityLtcg: 0, otherLtcg: ltcg, indexedLtcg: 0 }, "new").total;
  const perqTax = tax(perq, 0) - tax(0, 0);
  // The sale is at least a year after vesting, so it is taxed on its own on top of salary.
  const cgTax = (i.holding === "ltcg" ? tax(0, gain) : tax(gain, 0)) - tax(0, 0);
  return [perqTax, cgTax];
}

export function planEquity(i: EquityInput): EquityResult {
  const total = Math.floor(pos(i.units));
  const strike = i.type === "rsu" ? 0 : pos(i.strike);
  const fmv = pos(i.fmv);
  const price = pos(i.salePrice);
  let cumPct = 0;
  let allotted = 0;
  let capitalLoss = 0;
  const tranches = i.vest.map((raw, idx) => {
    const pct = pos(raw);
    cumPct += pct;
    // Cumulative rounding, so tranches add up to the grant.
    const upto = Math.round((total * cumPct) / 100);
    const units = upto - allotted;
    allotted = upto;
    const gross = units * price;
    const exerciseCost = units * strike;
    const perq = Math.max(0, fmv - strike) * units;
    const gain = Math.max(0, price - fmv) * units;
    capitalLoss += Math.max(0, fmv - price) * units;
    const [perqTax, cgTax] = taxes(i, perq, gain);
    return { year: idx + 1, pct, units, gross, exerciseCost, perqTax, cgTax, net: gross - exerciseCost - perqTax - cgTax };
  });
  const sum = (k: keyof Tranche) => tranches.reduce((s, t) => s + t[k], 0);
  const gross = sum("gross");
  const exerciseCost = sum("exerciseCost");
  const perqTax = sum("perqTax");
  const cgTax = sum("cgTax");
  return {
    tranches,
    units: sum("units"),
    gross,
    exerciseCost,
    perqTax,
    cgTax,
    net: sum("net"),
    upfront: exerciseCost + perqTax,
    taxDrag: gross > 0 ? ((perqTax + cgTax) / gross) * 100 : 0,
    capitalLoss,
    vestTotal: cumPct,
  };
}
