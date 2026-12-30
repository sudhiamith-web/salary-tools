// City-to-city salary converter: the pay needed in another city to keep the
// same monthly savings.
//
// Rent, commute and living figures are rough planning ASSUMPTIONS for 2026, not
// a published index; users can replace rent with their own.
// Tax: New Regime, Tax Year 2026-27. PF: 12% of Basic (taken as 50% of pay) up
// to the ₹25,000 wage ceiling. Professional Tax top band, checked 30 Dec 2026.
// Pay is treated as fixed gross salary, with employer PF paid on top.

import { annualTax } from "@/lib/calculators/offerCompare";
import { NEW_EPF_WAGE_CEILING } from "@/lib/calculators/epfWageCeiling";
import { smallestMeeting } from "@/lib/calculators/solve";

export const CITY_DATA = {
  bengaluru: { name: "Bengaluru", annualPt: 2500, rent2bhk: 38000, commute: 6500, living: 19000 },
  mumbai: { name: "Mumbai", annualPt: 2500, rent2bhk: 58000, commute: 7000, living: 22000 },
  delhi: { name: "Delhi NCR", annualPt: 0, rent2bhk: 36000, commute: 6000, living: 18500 },
  hyderabad: { name: "Hyderabad", annualPt: 2400, rent2bhk: 27000, commute: 5000, living: 16500 },
  pune: { name: "Pune", annualPt: 2500, rent2bhk: 28000, commute: 5000, living: 17000 },
  chennai: { name: "Chennai", annualPt: 2500, rent2bhk: 29000, commute: 5000, living: 16500 },
  kolkata: { name: "Kolkata", annualPt: 2400, rent2bhk: 22000, commute: 4200, living: 15000 },
  ahmedabad: { name: "Ahmedabad", annualPt: 2400, rent2bhk: 21000, commute: 4200, living: 15000 },
  tier2: { name: "Tier-2 city (typical)", annualPt: 0, rent2bhk: 16000, commute: 3500, living: 13000 },
} as const;
export type CityKey = keyof typeof CITY_DATA;

export const HOUSING = { shared: { label: "Shared flat / PG", mult: 0.38 }, "1bhk": { label: "1 BHK", mult: 0.68 }, "2bhk": { label: "2 BHK", mult: 1 }, "3bhk": { label: "3 BHK", mult: 1.45 } } as const;
export const LIFESTYLE = { single: { label: "Single", mult: 0.72, commute: 0.85 }, couple: { label: "Couple, no children", mult: 1, commute: 1 }, family: { label: "Family with 1–2 children", mult: 1.42, commute: 1.25 } } as const;
export type Housing = keyof typeof HOUSING;
export type Lifestyle = keyof typeof LIFESTYLE;

export interface CityInput {
  pay: number; // annual fixed
  from: CityKey;
  to: CityKey;
  lifestyle: Lifestyle;
  housing: Housing;
  rentFrom: number | null; // null = preset
  rentTo: number | null;
}

export interface CityCosts {
  name: string;
  annualPt: number;
  rent: number;
  commute: number;
  living: number;
  total: number;
}

export function cityCosts(key: CityKey, lifestyle: Lifestyle, housing: Housing, rentOverride: number | null = null): CityCosts {
  const c = CITY_DATA[key];
  const rent = rentOverride !== null && rentOverride >= 0 ? rentOverride : Math.round(c.rent2bhk * HOUSING[housing].mult);
  const commute = Math.round(c.commute * LIFESTYLE[lifestyle].commute);
  const living = Math.round(c.living * LIFESTYLE[lifestyle].mult);
  return { name: c.name, annualPt: c.annualPt, rent, commute, living, total: rent + commute + living };
}

export function monthlyInHand(pay: number, annualPt: number): number {
  if (!(pay > 0)) return 0;
  const pf = Math.min(pay * 0.5, NEW_EPF_WAGE_CEILING * 12) * 0.12;
  return Math.max(0, (pay - annualTax(pay, "new", 0) - pf - annualPt) / 12);
}

export function compareCities(i: CityInput) {
  const pay = Number.isFinite(i.pay) && i.pay > 0 ? i.pay : 0;
  const from = cityCosts(i.from, i.lifestyle, i.housing, i.rentFrom);
  const to = cityCosts(i.to, i.lifestyle, i.housing, i.rentTo);
  const inHandFrom = monthlyInHand(pay, from.annualPt);
  const inHandTo = monthlyInHand(pay, to.annualPt);
  const saveFrom = inHandFrom - from.total;
  const saveTo = inHandTo - to.total;
  const target = Math.max(0, to.total + saveFrom);
  const needed = smallestMeeting((x) => monthlyInHand(x, to.annualPt), target - 0.5, 0, pay * 3 + 6000000);
  const equivalent = Math.round(needed / 1000) * 1000;
  return {
    from,
    to,
    inHandFrom,
    inHandTo,
    saveFrom,
    saveTo,
    saveDelta: saveTo - saveFrom,
    expenseDelta: to.total - from.total,
    equivalent,
    diffPct: pay > 0 ? ((equivalent - pay) / pay) * 100 : 0,
  };
}
