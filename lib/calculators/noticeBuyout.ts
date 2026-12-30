// Notice period buyout: shortfall recovery, earned-leave offset and the
// gross-up needed if a new employer reimburses it.
//
// Recovery = shortfall days × (Gross or Basic ÷ month divisor). The basis,
// divisor and leave adjustment come from the employment contract, not a statute.
//
// A reimbursement from the new employer is salary. "auto" finds the smallest
// amount that leaves the net buyout after the extra New Regime tax it causes
// (Tax Year 2026-27, incomeTax.ts), so the rebate limit and surcharge are
// handled. Verified 30 Dec 2026.
//
// Not modelled: old regime, tax on leave encashment (exempt within limits),
// joining-bonus clawback.

import { annualTax } from "@/lib/calculators/offerCompare";
import { smallestMeeting } from "@/lib/calculators/solve";

export type Basis = "gross" | "basic";

export interface NoticeInput {
  monthlyGross: number;
  monthlyBasic: number;
  totalNotice: number;
  daysServed: number;
  basis: Basis;
  divisor: number;
  earnedLeaves: number;
  leaveBasis: Basis;
  reimbursed: boolean;
  taxRate: "auto" | number; // a number includes cess, e.g. 0.312
  newAnnualSalary: number; // used when taxRate is "auto"
}

export interface NoticeResult {
  shortfallDays: number;
  perDayRecovery: number;
  perDayLeave: number;
  grossBuyout: number;
  leaveOffset: number;
  netPayable: number;
  surplusLeave: number;
  reimbursement: number; // grossed up; 0 when not reimbursed
  taxOnReimbursement: number;
  effectiveRate: number;
  outOfPocket: number; // after the new employer's reimbursement
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function grossUp(net: number, rate: "auto" | number, salary: number): number {
  if (net <= 0) return 0;
  if (rate !== "auto") return rate >= 0 && rate < 1 ? net / (1 - rate) : net;
  const base = annualTax(salary, "new", 0);
  const kept = (r: number) => r - (annualTax(salary + r, "new", 0) - base);
  return smallestMeeting(kept, net - 0.5, net, net * 2 + 1000000);
}

export function computeNotice(i: NoticeInput): NoticeResult {
  const gross = pos(i.monthlyGross);
  const basic = pos(i.monthlyBasic);
  const divisor = pos(i.divisor) || 30;
  const shortfallDays = Math.max(0, pos(i.totalNotice) - pos(i.daysServed));
  const perDayRecovery = (i.basis === "gross" ? gross : basic) / divisor;
  const perDayLeave = (i.leaveBasis === "gross" ? gross : basic) / divisor;
  const grossBuyout = shortfallDays * perDayRecovery;
  const leaveOffset = pos(i.earnedLeaves) * perDayLeave;
  const netPayable = Math.max(0, grossBuyout - leaveOffset);
  const surplusLeave = Math.max(0, leaveOffset - grossBuyout);
  const reimbursement = i.reimbursed ? Math.round(grossUp(netPayable, i.taxRate, pos(i.newAnnualSalary))) : 0;
  const taxOnReimbursement = i.reimbursed ? Math.max(0, reimbursement - netPayable) : 0;
  return {
    shortfallDays,
    perDayRecovery,
    perDayLeave,
    grossBuyout,
    leaveOffset,
    netPayable,
    surplusLeave,
    reimbursement,
    taxOnReimbursement,
    effectiveRate: reimbursement > 0 ? taxOnReimbursement / reimbursement : 0,
    outOfPocket: i.reimbursed ? 0 : netPayable,
  };
}
