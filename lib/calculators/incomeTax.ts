// Full income-tax computation for a resident individual or HUF:
// slab-rate income, dividends, special-rate capital gains, rebate,
// surcharge with marginal relief, and cess.
// Verified Dec 2026 for Tax Year 2026-27 (Income-tax Act, 2025).
// Re-check after every Union Budget.
//
// Not modelled: non-residents, AMT, lottery and crypto income, agricultural
// income aggregation.

import { CESS_RATE, SECTION_87A_INCOME_LIMIT, computeSlabTax } from "@/lib/calculators/salary";
import { OLD_REGIME_87A_INCOME_LIMIT, OLD_REGIME_87A_REBATE_CAP } from "@/lib/calculators/oldRegime";

export type Regime = "new" | "old";
export type AgeBand = "under60" | "senior" | "superSenior";
export type Taxpayer = "individual" | "huf";

export const EQUITY_STCG_RATE = 0.2;
export const LTCG_RATE = 0.125;
export const INDEXED_LTCG_RATE = 0.2;
export const EQUITY_LTCG_EXEMPTION = 125000;

export interface Income {
  slab: number; // taxed at slab rates, after deductions, excluding dividends
  dividend: number;
  equityStcg: number;
  equityLtcg: number;
  otherLtcg: number; // 12.5%
  indexedLtcg: number; // pre-23-Jul-2024 property taxed at 20% with indexation
}

export interface TaxBreakdown {
  slabTax: number; // after rebate
  gainsTax: number; // after rebate
  surcharge: number;
  cess: number;
  total: number;
}

export function slabRateTax(taxable: number, regime: Regime, age: AgeBand): number {
  if (regime === "new") return computeSlabTax(taxable);
  const exempt = age === "superSenior" ? 500000 : age === "senior" ? 300000 : 250000;
  return (
    Math.max(0, Math.min(taxable, 500000) - exempt) * 0.05 +
    Math.max(0, Math.min(taxable, 1000000) - 500000) * 0.2 +
    Math.max(0, taxable - 1000000) * 0.3
  );
}

function basicExemption(regime: Regime, age: AgeBand): number {
  if (regime === "new") return 400000;
  return age === "superSenior" ? 500000 : age === "senior" ? 300000 : 250000;
}

const totalOf = (i: Income) =>
  i.slab + i.dividend + i.equityStcg + i.equityLtcg + i.otherLtcg + i.indexedLtcg;

/** Tax and surcharge (before cess) without surcharge marginal relief. */
function raw(i: Income, regime: Regime, age: AgeBand, who: Taxpayer) {
  const normal = i.slab + i.dividend;
  const total = totalOf(i);
  let slabTax = slabRateTax(normal, regime, age);

  // Unused basic exemption reduces capital gains, highest rate first.
  let unused = Math.max(0, basicExemption(regime, age) - normal);
  const use = (gain: number) => {
    const u = Math.min(unused, gain);
    unused -= u;
    return gain - u;
  };
  const indexed = use(i.indexedLtcg);
  const stcg = use(i.equityStcg);
  const other = use(i.otherLtcg);
  const equity = use(i.equityLtcg);
  let stcgAndOther = stcg * EQUITY_STCG_RATE + other * LTCG_RATE + indexed * INDEXED_LTCG_RATE;
  const equityLtcgTax = Math.max(0, equity - EQUITY_LTCG_EXEMPTION) * LTCG_RATE;

  // Rebate is for resident individuals only.
  if (who === "individual") {
    if (regime === "new") {
      // Slab-rate tax only; marginal relief just above the limit.
      slabTax = total <= SECTION_87A_INCOME_LIMIT ? 0 : Math.min(slabTax, total - SECTION_87A_INCOME_LIMIT);
    } else if (total <= OLD_REGIME_87A_INCOME_LIMIT) {
      // Never against listed-equity long-term gains.
      let rebate = OLD_REGIME_87A_REBATE_CAP;
      const onSlab = Math.min(rebate, slabTax);
      slabTax -= onSlab;
      rebate -= onSlab;
      stcgAndOther -= Math.min(rebate, stcgAndOther);
    }
  }

  const gainsTax = stcgAndOther + equityLtcgTax;

  // 10% / 15% look at all income; 25% / 37% ignore dividends and these gains.
  const ordinary = i.slab;
  let rate = 0;
  if (ordinary > 50000000 && regime === "old") rate = 0.37;
  else if (ordinary > 20000000) rate = 0.25;
  else if (total > 10000000) rate = 0.15;
  else if (total > 5000000) rate = 0.1;
  const cappedRate = Math.min(rate, 0.15); // dividends and capital gains
  const dividendTax = normal > 0 ? (slabTax * i.dividend) / normal : 0;
  const surcharge = (slabTax - dividendTax) * rate + (dividendTax + gainsTax) * cappedRate;

  return { slabTax, gainsTax, surcharge };
}

/** Lowers income by `excess`, slab income first. */
function reduce(i: Income, excess: number): Income {
  const out = { ...i };
  for (const key of ["slab", "dividend", "equityStcg", "otherLtcg", "indexedLtcg", "equityLtcg"] as const) {
    const cut = Math.min(out[key], excess);
    out[key] -= cut;
    excess -= cut;
  }
  return out;
}

export function computeTax(
  income: Income,
  regime: Regime,
  age: AgeBand = "under60",
  who: Taxpayer = "individual",
): TaxBreakdown {
  const now = raw(income, regime, age, who);
  let { surcharge } = now;
  const base = now.slabTax + now.gainsTax;

  // Surcharge marginal relief: crossing a threshold can't cost more than the
  // income above it.
  const total = totalOf(income);
  const thresholds: [number, number][] = [
    [5000000, total],
    [10000000, total],
    [20000000, income.slab],
    ...(regime === "old" ? ([[50000000, income.slab]] as [number, number][]) : []),
  ];
  for (const [limit, measure] of thresholds) {
    if (measure <= limit) continue;
    const excess = measure - limit;
    const at = raw(reduce(income, excess), regime, age, who);
    const cap = at.slabTax + at.gainsTax + at.surcharge + excess;
    surcharge = Math.max(0, Math.min(surcharge, cap - base));
  }

  const cess = (base + surcharge) * CESS_RATE;
  return {
    slabTax: now.slabTax,
    gainsTax: now.gainsTax,
    surcharge,
    cess,
    total: Math.round(base + surcharge + cess),
  };
}
