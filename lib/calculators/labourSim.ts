// Labour Codes Transition Simulator: effect on an employee of raising
// Basic + DA to the 50% wage floor.
//
// Simplifications: everything other than Basic + DA is treated as an allowance
// (the Labour Code Salary Structure Checker does the component-level test); pay
// is level over the tenure; no PF interest; new tax regime, TY 2026-27.
// Gratuity: 15/26 of monthly wages per year of service; 1 year to qualify for
// fixed-term employees, 5 years otherwise.

import { annualTax, CITIES, type City } from "@/lib/calculators/offerCompare";
import { WAGE_TEST_SHARE, EPF_WAGE_CEILING, PF_RATE, GRATUITY_DAYS, GRATUITY_DIVISOR } from "@/lib/hr/wageStructure";

export type PfMode = "full" | "cap";
export type EmpType = "perm" | "fte";

export interface SimInput {
  gross: number; // monthly
  basicPct: number;
  pfMode: PfMode;
  empType: EmpType;
  tenure: number; // years
  city: City;
  inCtc: boolean; // employer PF and gratuity sit inside gross
}

export interface Side {
  wages: number;
  employeePf: number;
  employerPf: number;
  gratuity: number; // monthly accrual
  tax: number;
  pt: number;
  inHand: number;
}

const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo);

function side(i: SimInput, gross: number, wages: number): Side {
  const pf = (i.pfMode === "cap" ? Math.min(wages, EPF_WAGE_CEILING) : wages) * PF_RATE;
  const gratuity = (wages * GRATUITY_DAYS) / GRATUITY_DIVISOR / 12;
  const taxable = i.inCtc ? Math.max(0, gross - pf - gratuity) : gross;
  const tax = annualTax(taxable * 12, "new", 0) / 12;
  const pt = gross > 0 ? CITIES[i.city].annualPt / 12 : 0;
  return { wages, employeePf: pf, employerPf: pf, gratuity, tax, pt, inHand: Math.max(0, taxable - tax - pf - pt) };
}

export function simulate(i: SimInput) {
  const gross = clamp(i.gross, 0, 1e9);
  const tenure = Math.round(clamp(i.tenure, 1, 40));
  const basic = (gross * clamp(i.basicPct, 0, 100)) / 100;
  const target = Math.max(basic, gross * WAGE_TEST_SHARE);
  const now = side(i, gross, basic);
  const next = side(i, gross, target);

  const inHandChange = next.inHand - now.inHand;
  const pfChange = next.employeePf + next.employerPf - now.employeePf - now.employerPf;
  const gratuityChangeYear = (next.gratuity - now.gratuity) * 12;
  const eligible = tenure >= (i.empType === "fte" ? 1 : 5);

  const extraPf = pfChange * 12 * tenure;
  const extraGratuity = eligible ? gratuityChangeYear * tenure : 0;
  const takeHomeTotal = inHandChange * 12 * tenure;

  return {
    now,
    next,
    tenure,
    addBack: target - basic,
    inHandChange,
    pfChange,
    gratuityChangeYear,
    eligible,
    extraPf,
    extraGratuity,
    takeHomeTotal,
    netGain: extraPf + extraGratuity + takeHomeTotal,
  };
}

