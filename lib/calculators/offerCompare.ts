// Offer Letter Comparator: two job offers, monthly in-hand and 3-year cash.
// Income tax comes from lib/calculators/incomeTax.ts (Tax Year 2026-27).
// PF ceiling ₹25,000 a month from 17 Sep 2026 (S.O. 5109(E)).
// Professional Tax checked 30 Dec 2026: Maharashtra and Karnataka ₹200 a month
// with ₹300 in February; Greater Chennai ₹1,250 a half-year; Telangana ₹200 a
// month. Delhi, Haryana and UP levy none. Top salary band assumed.
//
// Simplifications: Basic = 50% of fixed pay; no salary hikes over 3 years;
// ESOP/RSU shown at grant value before tax; joining bonus assumed kept
// (clawback not deducted); HRA and other old-regime claims entered as one total.

import { computeTax, type Regime } from "@/lib/calculators/incomeTax";
import { STANDARD_DEDUCTION_SALARIED } from "@/lib/calculators/salary";
import { NEW_EPF_WAGE_CEILING } from "@/lib/calculators/epfWageCeiling";

export type { Regime };
export const OLD_STANDARD_DEDUCTION = 50000;
export const GRATUITY_RATE = 0.0481;
const PF_RATE = 0.12;

export const CITIES = {
  mhka: { label: "Bengaluru / Mumbai / Pune", annualPt: 2500 },
  chennai: { label: "Chennai", annualPt: 2500 },
  hyderabad: { label: "Hyderabad", annualPt: 2400 },
  ncr: { label: "Delhi NCR / Gurugram / Noida", annualPt: 0 },
} as const;
export type City = keyof typeof CITIES;

export type PfMode = "cap" | "full";

export interface Offer {
  name: string;
  ctc: number;
  fixed: number;
  varPct: number;
  varPayout: number;
  joining: number;
  clawback: number; // years
  esop: number; // a year
  buyout: number;
  pfMode: PfMode;
  city: City;
  pfInFixed: boolean; // employer PF and gratuity sit inside fixed pay
}

export interface OfferResult {
  grossFixed: number;
  variable: number;
  oneTime: number;
  employeePf: number;
  pt: number;
  taxFixed: number;
  taxY1: number;
  monthlyInHand: number;
  netY1: number;
  netLater: number; // each of years 2 and 3
  net3: number;
  total3: number; // net3 + ESOPs
  chart: { fixed: number; variable: number; bonus: number; esop: number; deductions: number };
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function annualTax(gross: number, regime: Regime, oldDeductions: number): number {
  const less = regime === "new" ? STANDARD_DEDUCTION_SALARIED : OLD_STANDARD_DEDUCTION + pos(oldDeductions);
  const slab = Math.max(0, gross - less);
  return computeTax({ slab, dividend: 0, equityStcg: 0, equityLtcg: 0, otherLtcg: 0, indexedLtcg: 0 }, regime).total;
}

export function evaluateOffer(o: Offer, regime: Regime, oldDeductions: number): OfferResult {
  const fixed = pos(o.fixed);
  const basic = fixed * 0.5;
  const employeePf = (o.pfMode === "cap" ? Math.min(basic, NEW_EPF_WAGE_CEILING * 12) : basic) * PF_RATE;
  const pt = fixed > 0 ? CITIES[o.city].annualPt : 0;
  const grossFixed = o.pfInFixed ? Math.max(0, fixed - employeePf - basic * GRATUITY_RATE) : fixed;
  const variable = fixed * (pos(o.varPct) / 100) * (pos(o.varPayout) / 100);
  const oneTime = pos(o.joining) + pos(o.buyout);
  const esop = pos(o.esop);

  const taxFixed = annualTax(grossFixed, regime, oldDeductions);
  const taxLater = annualTax(grossFixed + variable, regime, oldDeductions);
  const taxY1 = annualTax(grossFixed + variable + oneTime, regime, oldDeductions);
  const net = (gross: number, tax: number) => Math.max(0, gross - tax - employeePf - pt);

  const fixedNet = net(grossFixed, taxFixed);
  const netLater = net(grossFixed + variable, taxLater);
  const netY1 = net(grossFixed + variable + oneTime, taxY1);
  const net3 = netY1 + netLater * 2;

  return {
    grossFixed,
    variable,
    oneTime,
    employeePf,
    pt,
    taxFixed,
    taxY1,
    monthlyInHand: fixedNet / 12,
    netY1,
    netLater,
    net3,
    total3: net3 + esop * 3,
    chart: {
      fixed: fixedNet,
      variable: Math.max(0, netLater - fixedNet),
      bonus: Math.max(0, netY1 - netLater),
      esop,
      deductions: taxY1 + employeePf + pt,
    },
  };
}
