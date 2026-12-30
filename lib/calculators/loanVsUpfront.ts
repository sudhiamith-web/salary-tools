// Loan vs Upfront Payment (home or car)
//
// Question answered: with the same savings and the same monthly budget, does
// a buyer end up richer by paying as much as they can upfront, or by paying
// only the minimum down payment and investing the rest?
//
// Method
//   upfront: down payment = as much of the savings as possible (the rest is
//            borrowed). Each month, (minimum-down EMI - own EMI) is invested.
//   loan:    down payment = the minimum. Savings left over are invested on
//            day one. The whole monthly budget goes to the EMI.
//   Winner = larger after-tax investment value when the loan ends. The asset
//   is the same in both cases, so resale value or appreciation cancels out.
//
// Tax (verified 30 Dec 2026, Income-tax Act, 2025, tax year 2026-27)
//   Self-occupied home, old regime only: interest up to Rs 2,00,000 a year;
//   principal within the Rs 1,50,000 limit (the old 80C, now section 123).
//   Equity: 12.5% + 4% cess on long-term gains above Rs 1,25,000.
//   FD / debt: taxed every year at the slab rate + cess.
//
// Simplifications: one slab rate for the whole tenure; no surcharge or 87A
// rebate; loan years treated as tax years; equity sold once at the end and all
// gains treated as long-term; no rented property, business-use car or joint loan.

export type LoanKind = "home" | "car";
export type InvestType = "fd" | "equity" | "custom";
export type TaxRegime = "new" | "old";

export const HOME_INTEREST_LIMIT = 200000;
export const PRINCIPAL_LIMIT = 150000;
export const EQUITY_EXEMPTION = 125000;
export const EQUITY_LTCG_RATE = 0.125;
export const CESS = 0.04;

export interface LoanVsUpfrontInput {
  kind: LoanKind;
  price: number;
  money: number; // savings available for this purchase
  minDownPct: number;
  loanRate: number; // % a year, reducing balance
  years: number;
  feePct: number; // processing fee, % of loan
  invest: InvestType;
  expReturn: number; // % a year; already after tax when invest = "custom"
  slab: number; // %
  regime: TaxRegime; // home only
  used80c: number; // home only
}

export interface Option {
  downPayment: number;
  loan: number;
  fee: number;
  emi: number;
  totalInterest: number;
  taxSaved: number;
  investedAtStart: number;
  investedMonthly: number;
  investmentTax: number; // tax on equity gains at the end
  finalValue: number; // after tax
}

export interface LoanVsUpfrontResult {
  upfront: Option;
  loan: Option;
  difference: number; // loan.finalValue - upfront.finalValue
  monthlyBudget: number;
}

export type Outcome =
  | { ok: false; needed: number } // savings do not cover the minimum down payment
  | ({ ok: true } & LoanVsUpfrontResult);

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function emiAmount(principal: number, ratePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = ratePct / 1200;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

function sanitise(i: LoanVsUpfrontInput): LoanVsUpfrontInput {
  return {
    ...i,
    price: nonNeg(i.price),
    money: nonNeg(i.money),
    minDownPct: Math.min(100, nonNeg(i.minDownPct)),
    loanRate: Math.min(50, nonNeg(i.loanRate)),
    years: Math.min(30, Math.max(1, Math.round(nonNeg(i.years)))),
    feePct: Math.min(10, nonNeg(i.feePct)),
    expReturn: Math.min(50, nonNeg(i.expReturn)),
    used80c: Math.min(PRINCIPAL_LIMIT, nonNeg(i.used80c)),
  };
}

function simulate(i: LoanVsUpfrontInput, down: number, budget: number): Option {
  const months = i.years * 12;
  const loan = Math.max(0, i.price - down);
  const fee = (loan * i.feePct) / 100;
  const emi = emiAmount(loan, i.loanRate, months);
  const taxRate = (i.slab / 100) * (1 + CESS);

  const annual = (i.expReturn / 100) * (i.invest === "fd" ? 1 - taxRate : 1);
  const growth = Math.pow(1 + annual, 1 / 12);

  const investedAtStart = Math.max(0, i.money - down - fee);
  const investedMonthly = Math.max(0, budget - emi);
  let value = investedAtStart;
  let contributed = investedAtStart;

  let balance = loan;
  let yearInterest = 0;
  let yearPrincipal = 0;
  let totalInterest = 0;
  let taxSaved = 0;
  const claims = i.kind === "home" && i.regime === "old";

  for (let m = 1; m <= months; m++) {
    const interest = (balance * i.loanRate) / 1200;
    const principal = Math.min(balance, emi - interest);
    balance -= principal;
    totalInterest += interest;
    yearInterest += interest;
    yearPrincipal += principal;

    value = value * growth + investedMonthly;
    contributed += investedMonthly;

    if (m % 12 === 0) {
      if (claims) {
        const deduction =
          Math.min(yearInterest, HOME_INTEREST_LIMIT) +
          Math.min(yearPrincipal, PRINCIPAL_LIMIT - i.used80c);
        const saving = deduction * taxRate;
        taxSaved += saving;
        value += saving;
        contributed += saving;
      }
      yearInterest = 0;
      yearPrincipal = 0;
    }
  }

  const investmentTax =
    i.invest === "equity"
      ? Math.max(0, value - contributed - EQUITY_EXEMPTION) * EQUITY_LTCG_RATE * (1 + CESS)
      : 0;

  return {
    downPayment: down,
    loan,
    fee,
    emi,
    totalInterest,
    taxSaved,
    investedAtStart,
    investedMonthly,
    investmentTax,
    finalValue: value - investmentTax,
  };
}

export function compareLoanVsUpfront(input: LoanVsUpfrontInput): Outcome {
  const i = sanitise(input);
  const f = i.feePct / 100;
  const minDown = (i.price * i.minDownPct) / 100;
  const needed = minDown + (i.price - minDown) * f;
  if (i.money < needed - 0.5) return { ok: false, needed };

  // Pay everything if possible; otherwise down + fee on the balance = savings.
  const maxDown = i.money >= i.price ? i.price : Math.max(minDown, (i.money - i.price * f) / (1 - f));
  const budget = emiAmount(i.price - minDown, i.loanRate, i.years * 12);

  const upfront = simulate(i, maxDown, budget);
  const loan = simulate(i, minDown, budget);
  return { ok: true, upfront, loan, difference: loan.finalValue - upfront.finalValue, monthlyBudget: budget };
}

export const MAX_SEARCH_RETURN = 40;

export type BreakEven =
  | { type: "rate"; rate: number } // loan wins above this return
  | { type: "loanAlways" }
  | { type: "upfrontAlways" }
  | { type: "same" };

export function breakEvenReturn(input: LoanVsUpfrontInput): BreakEven {
  const gap = (r: number) => {
    const o = compareLoanVsUpfront({ ...input, expReturn: r });
    return o.ok ? o.difference : 0;
  };
  const low = gap(0);
  const high = gap(MAX_SEARCH_RETURN);
  if (Math.abs(low) < 1 && Math.abs(high) < 1) return { type: "same" };
  if (low >= 0) return { type: "loanAlways" };
  if (high < 0) return { type: "upfrontAlways" };
  let lo = 0;
  let hi = MAX_SEARCH_RETURN;
  for (let n = 0; n < 40; n++) {
    const mid = (lo + hi) / 2;
    if (gap(mid) < 0) lo = mid;
    else hi = mid;
  }
  return { type: "rate", rate: (lo + hi) / 2 };
}
