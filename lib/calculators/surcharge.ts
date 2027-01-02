// Surcharge on slab-rate income, with marginal relief: crossing a threshold
// can't cost more than the income above it. Capital gains and dividends have a
// lower cap; use computeTax in incomeTax.ts when those are involved.

const THRESHOLDS = {
  new: [[5000000, 0.1], [10000000, 0.15], [20000000, 0.25]],
  old: [[5000000, 0.1], [10000000, 0.15], [20000000, 0.25], [50000000, 0.37]],
};

/** `taxAt` gives tax after rebate, before surcharge and cess, on a taxable income. */
export function slabSurcharge(taxable: number, regime: "new" | "old", taxAt: (income: number) => number): number {
  const bands = THRESHOLDS[regime];
  let i = bands.length - 1;
  while (i >= 0 && taxable <= bands[i][0]) i--;
  if (i < 0) return 0;
  const [limit, rate] = bands[i];
  const tax = taxAt(taxable);
  const atLimit = taxAt(limit) * (1 + (i > 0 ? bands[i - 1][1] : 0));
  return Math.max(0, Math.min(tax * rate, atLimit + (taxable - limit) - tax));
}
