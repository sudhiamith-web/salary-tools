// Tax Saving Check: compares both regimes, then works out which steps would
// lower a salaried person's tax. Pure logic, no React.
// Verified Dec 2026 for Tax Year 2026-27 (Income-tax Act, 2025 and
// Income-tax Rules, 2026). Re-check after every Union Budget.
//
// Scope: resident salaried individual, total income up to ₹50 lakh.
// Not modelled: surcharge, business income, capital gains, HUF.
// Assumptions: private-sector employer; "salary" excludes employer PF/NPS;
// one voucher meal a day, 22 days a month; parents and adult children have
// no salary income.

import {
  CESS_RATE,
  SECTION_87A_INCOME_LIMIT,
  STANDARD_DEDUCTION_SALARIED,
  computeSlabTax,
} from "@/lib/calculators/salary";
import {
  OLD_REGIME_87A_INCOME_LIMIT,
  OLD_REGIME_87A_REBATE_CAP,
  OLD_REGIME_STANDARD_DEDUCTION,
} from "@/lib/calculators/oldRegime";
import { computeHRAExemption } from "@/lib/calculators/hra";
import { SECTION_80C_LIMIT, SECTION_80CCD_1B_LIMIT } from "@/lib/calculators/section80c";

export type Regime = "new" | "old";
export type AgeBand = "under60" | "senior" | "superSenior";

export const MAX_INCOME = 5000000;
export const MEAL_ANNUAL_LIMIT = 200 * 22 * 12;
export const EMPLOYER_NPS_RATE: Record<Regime, number> = { new: 0.14, old: 0.1 };
export const EMPLOYER_AGGREGATE_LIMIT = 750000;
export const HOME_LOAN_INTEREST_LIMIT = 200000;
export const EDUCATION_ALLOWANCE_PER_CHILD = 3000 * 12; // old regime, max 2 children

export interface TaxSavingInput {
  salary: number;
  basic: number;
  hraReceived: number;
  savingsInterest: number;
  otherInterest: number; // FD, RD, bonds
  age: AgeBand;
  currentRegime: Regime;
  rentAnnual: number;
  bigCity: boolean;
  parentsOwnHomeYouLiveIn: boolean;
  employerNps: number;
  mealBenefit: number;
  invested80C: number; // includes own EPF
  ownNps: number;
  healthSelf: number;
  healthParents: number;
  homeLoanInterest: number; // self-occupied house
  educationLoanInterest: number;
  hasParents: boolean;
  parentsSenior: boolean;
  parentsIncome: number; // the lower-earning parent, a year
  hasAdultChild: boolean;
  adultChildIncome: number;
  minorChildren: number;
}

export const DEFAULT_INPUT: TaxSavingInput = {
  salary: 1800000,
  basic: 900000,
  hraReceived: 360000,
  savingsInterest: 8000,
  otherInterest: 0,
  age: "under60",
  currentRegime: "new",
  rentAnnual: 300000,
  bigCity: true,
  parentsOwnHomeYouLiveIn: false,
  employerNps: 0,
  mealBenefit: 0,
  invested80C: 100000,
  ownNps: 0,
  healthSelf: 15000,
  healthParents: 0,
  homeLoanInterest: 0,
  educationLoanInterest: 0,
  hasParents: false,
  parentsSenior: true,
  parentsIncome: 0,
  hasAdultChild: false,
  adultChildIncome: 0,
  minorChildren: 0,
};

// ---------------------------------------------------------------- tax

function oldSlabTax(taxable: number, age: AgeBand): number {
  const exempt = age === "superSenior" ? 500000 : age === "senior" ? 300000 : 250000;
  const five = Math.max(0, Math.min(taxable, 500000) - exempt) * 0.05;
  const twenty = Math.max(0, Math.min(taxable, 1000000) - 500000) * 0.2;
  const thirty = Math.max(0, taxable - 1000000) * 0.3;
  return five + twenty + thirty;
}

export function taxOnTaxable(taxable: number, regime: Regime, age: AgeBand): number {
  let tax: number;
  if (regime === "new") {
    tax = computeSlabTax(taxable);
    tax = taxable <= SECTION_87A_INCOME_LIMIT ? 0 : Math.min(tax, taxable - SECTION_87A_INCOME_LIMIT);
  } else {
    tax = oldSlabTax(taxable, age);
    if (taxable <= OLD_REGIME_87A_INCOME_LIMIT) tax = Math.max(0, tax - OLD_REGIME_87A_REBATE_CAP);
  }
  return Math.round(tax * (1 + CESS_RATE));
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** The person's own tax for a year, under one regime. */
export function ownTax(i: TaxSavingInput, regime: Regime): number {
  const salary = pos(i.salary);
  const basic = Math.min(pos(i.basic), salary);
  const interest = pos(i.savingsInterest) + pos(i.otherInterest);
  // Employer NPS above the limit is taxable salary.
  const npsExcess = Math.max(0, pos(i.employerNps) - basic * EMPLOYER_NPS_RATE[regime]);
  const std = regime === "new" ? STANDARD_DEDUCTION_SALARIED : OLD_REGIME_STANDARD_DEDUCTION;
  const meals = Math.min(pos(i.mealBenefit), MEAL_ANNUAL_LIMIT);
  let income = Math.max(0, salary + npsExcess - meals - std) + interest;

  if (regime === "new") return taxOnTaxable(income, regime, i.age);

  const hra = computeHRAExemption({
    basicAnnual: basic,
    hraReceivedAnnual: Math.min(pos(i.hraReceived), salary),
    rentPaidAnnual: pos(i.rentAnnual),
    isMetro: i.bigCity,
  }).exemptAnnual;

  const senior = i.age !== "under60";
  let deductions =
    Math.min(pos(i.invested80C), SECTION_80C_LIMIT) +
    Math.min(pos(i.ownNps), SECTION_80CCD_1B_LIMIT) +
    Math.min(pos(i.healthSelf), senior ? 50000 : 25000) +
    Math.min(pos(i.healthParents), i.parentsSenior ? 50000 : 25000) +
    Math.min(pos(i.homeLoanInterest), HOME_LOAN_INTEREST_LIMIT) +
    pos(i.educationLoanInterest) +
    (senior ? Math.min(interest, 50000) : Math.min(pos(i.savingsInterest), 10000));

  income = Math.max(0, income - hra);
  // Rent deduction for people whose salary has no HRA.
  if (pos(i.hraReceived) === 0 && pos(i.rentAnnual) > 0) {
    const total = Math.max(0, income - deductions);
    deductions += Math.max(0, Math.min(60000, total * 0.25, pos(i.rentAnnual) - total * 0.1));
  }
  return taxOnTaxable(Math.max(0, income - deductions), regime, i.age);
}

/** Tax of a relative without salary income, under whichever regime is cheaper. */
export function relativeTax(income: number, senior: boolean, interest = 0): number {
  const age: AgeBand = senior ? "senior" : "under60";
  const oldDeduction = senior ? Math.min(interest, 50000) : 0;
  return Math.min(
    taxOnTaxable(pos(income), "new", age),
    taxOnTaxable(Math.max(0, pos(income) - oldDeduction), "old", age),
  );
}

// ------------------------------------------------------------- actions

export type ActionKind = "salary" | "invest" | "spend" | "family";

interface Scenario {
  input: TaxSavingInput;
  familyExtra: number; // extra tax paid by a relative
}

export interface Action {
  id: string;
  kind: ActionKind;
  title: string;
  amount: number; // rupees moved, invested or spent in a year
  amountOld?: number; // when the old-regime figure differs
  regimes: Regime[];
  when: string;
  how: string;
  proof: string;
  catch: string;
  apply: (s: Scenario, regime: Regime) => Scenario;
}

const BEFORE_MARCH = "Before 31 March 2027";
const SALARY_WHEN = "Ask HR now. Figure shown is for a full year";

const change = (s: Scenario, patch: Partial<TaxSavingInput>): Scenario => ({
  ...s,
  input: { ...s.input, ...patch },
});

export function buildActions(i: TaxSavingInput): Action[] {
  const list: Action[] = [];
  const salary = pos(i.salary);
  const basic = Math.min(pos(i.basic), salary);
  const senior = i.age !== "under60";

  const npsRoom = (regime: Regime) =>
    Math.round(
      Math.max(
        0,
        Math.min(basic * EMPLOYER_NPS_RATE[regime], EMPLOYER_AGGREGATE_LIMIT - basic * 0.12) - pos(i.employerNps),
      ),
    );
  if (npsRoom("new") > 0) {
    list.push({
      id: "employerNps",
      kind: "salary",
      title: "Route part of your salary into employer NPS",
      amount: npsRoom("new"),
      amountOld: npsRoom("old"),
      regimes: ["new", "old"],
      when: SALARY_WHEN,
      how: "Ask HR to restructure your CTC so the employer pays into your NPS account: up to 14% of basic in the new regime, 10% in the old.",
      proof: "PRAN (NPS account number) and your revised salary structure.",
      catch: "Take-home falls and the money is largely locked until retirement. Your employer has to offer it.",
      apply: (s, regime) =>
        change(s, {
          salary: s.input.salary - npsRoom(regime),
          employerNps: s.input.employerNps + npsRoom(regime),
        }),
    });
  }

  const mealRoom = Math.max(0, MEAL_ANNUAL_LIMIT - pos(i.mealBenefit));
  if (mealRoom > 0 && salary > mealRoom) {
    list.push({
      id: "meals",
      kind: "salary",
      title: "Take meal vouchers in place of taxable pay",
      amount: mealRoom,
      regimes: ["new", "old"],
      when: SALARY_WHEN,
      how: "Ask HR for a meal card or vouchers. Up to ₹200 a meal is tax-free; we assume one meal a day, 22 days a month.",
      proof: "Nothing to submit; payroll handles it.",
      catch: "Spendable only on food, and only if your employer offers it.",
      apply: (s) => change(s, { mealBenefit: s.input.mealBenefit + mealRoom }),
    });
  }

  const kids = Math.min(pos(i.minorChildren), 2);
  if (kids > 0) {
    const amount = Math.min(kids * EDUCATION_ALLOWANCE_PER_CHILD, salary);
    list.push({
      id: "education",
      kind: "salary",
      title: "Add a children's education allowance to your salary",
      amount,
      regimes: ["old"],
      when: SALARY_WHEN,
      how: "Ask HR to pay ₹3,000 a month per child (up to two children) as education allowance. Skip this if you already receive it.",
      proof: "School fee receipts, if payroll asks.",
      catch: "Old regime only, and your employer has to include it.",
      apply: (s) => change(s, { salary: s.input.salary - amount }),
    });
  }

  const room80C = Math.max(0, SECTION_80C_LIMIT - pos(i.invested80C));
  if (room80C > 0) {
    list.push({
      id: "80c",
      kind: "invest",
      title: "Use the rest of your 80C limit (now section 123)",
      amount: room80C,
      regimes: ["old"],
      when: BEFORE_MARCH,
      how: "First count children's tuition fees and home loan principal you already pay. Fill any gap with PPF, ELSS or VPF.",
      proof: "Investment statements, fee receipts, loan certificate.",
      catch: "Lock-ins apply: 3 years for ELSS, 15 years for PPF.",
      apply: (s) => change(s, { invested80C: s.input.invested80C + room80C }),
    });
  }

  const npsOwnRoom = Math.max(0, SECTION_80CCD_1B_LIMIT - pos(i.ownNps));
  if (npsOwnRoom > 0) {
    list.push({
      id: "ownNps",
      kind: "invest",
      title: "Put money into your own NPS account",
      amount: npsOwnRoom,
      regimes: ["old"],
      when: BEFORE_MARCH,
      how: "Invest in NPS Tier I through your bank or the eNPS website. This is over and above the ₹1.5 lakh limit.",
      proof: "NPS contribution statement.",
      catch: "Locked largely until retirement.",
      apply: (s) => change(s, { ownNps: s.input.ownNps + npsOwnRoom }),
    });
  }

  const selfRoom = Math.max(0, (senior ? 50000 : 25000) - pos(i.healthSelf));
  if (selfRoom > 0) {
    list.push({
      id: "healthSelf",
      kind: "spend",
      title: "Health cover for you and your family",
      amount: selfRoom,
      regimes: ["old"],
      when: BEFORE_MARCH,
      how: "Claim premiums you pay yourself, plus up to ₹5,000 of preventive check-ups within the same limit.",
      proof: "Premium receipt. Pay by a non-cash method.",
      catch: "The premium costs more than the tax it saves. Buy cover only if you need it.",
      apply: (s) => change(s, { healthSelf: s.input.healthSelf + selfRoom }),
    });
  }

  const parentsRoom = Math.max(0, (i.parentsSenior ? 50000 : 25000) - pos(i.healthParents));
  if (i.hasParents && parentsRoom > 0) {
    list.push({
      id: "healthParents",
      kind: "spend",
      title: "Pay for your parents' health cover",
      amount: parentsRoom,
      regimes: ["old"],
      when: BEFORE_MARCH,
      how: "Pay the premium yourself. For uninsured senior-citizen parents, their medical bills can count instead.",
      proof: "Premium receipt or medical bills, paid by a non-cash method.",
      catch: "This is real spending. It makes sense only if they need the cover or care.",
      apply: (s) => change(s, { healthParents: s.input.healthParents + parentsRoom }),
    });
  }

  if (i.hasParents && i.parentsOwnHomeYouLiveIn && pos(i.hraReceived) > 0 && pos(i.rentAnnual) === 0 && basic > 0) {
    const cap = Math.min(pos(i.hraReceived), basic * (i.bigCity ? 0.5 : 0.4));
    const rent = Math.round(cap + basic * 0.1);
    // Rent is house property income for the parent, after a 30% standard deduction.
    const extra =
      relativeTax(pos(i.parentsIncome) + rent * 0.7, i.parentsSenior) -
      relativeTax(i.parentsIncome, i.parentsSenior);
    list.push({
      id: "rentParents",
      kind: "family",
      title: "Pay rent to your parents and claim HRA",
      amount: rent,
      regimes: ["old"],
      when: "Start now; only months actually paid count",
      how: "Sign a rent agreement, pay monthly by bank transfer and give HR the declaration, stating that the landlord is your parent.",
      proof: "Agreement, bank proof, rent receipts, and your parent's PAN if rent is over ₹1 lakh a year.",
      catch: "Charge no more than a fair market rent; the figure shown is only the most that can count. Your parent must own the house and declare the rent. Their extra tax is already subtracted.",
      apply: (s) => ({
        input: { ...s.input, rentAnnual: rent },
        familyExtra: s.familyExtra + extra,
      }),
    });
  }

  const interest = pos(i.otherInterest);
  const receivers = [
    ...(i.hasParents
      ? [{ id: "giftParent", who: "a parent", income: pos(i.parentsIncome), senior: i.parentsSenior }]
      : []),
    ...(i.hasAdultChild
      ? [{ id: "giftChild", who: "your adult child", income: pos(i.adultChildIncome), senior: false }]
      : []),
  ];
  if (interest > 0) {
    // Only one receiver can get the same money, so keep the cheaper one.
    const best = receivers
      .map((r) => ({
        ...r,
        extra: relativeTax(r.income + interest, r.senior, interest) - relativeTax(r.income, r.senior),
      }))
      .sort((a, b) => a.extra - b.extra)[0];
    if (best) {
      list.push({
        id: best.id,
        kind: "family",
        title: `Gift your deposits to ${best.who}`,
        amount: interest,
        regimes: ["new", "old"],
        when: "Interest earned after the gift moves to them",
        how: `Gift the money by bank transfer with a short gift deed; ${best.who} invests it in their own name. The amount shown is the yearly interest that moves.`,
        proof: "Gift deed and bank trail.",
        catch: "The money legally becomes theirs. Their extra tax is already subtracted.",
        apply: (s) => ({
          input: { ...s.input, otherInterest: 0 },
          familyExtra: s.familyExtra + best.extra,
        }),
      });
    }
  }

  return list;
}

// -------------------------------------------------------------- result

export const DEFAULT_KINDS: ActionKind[] = ["salary", "invest"];

function run(i: TaxSavingInput, actions: Action[], regime: Regime): number {
  const end = actions
    .filter((a) => a.regimes.includes(regime))
    .reduce((s, a) => a.apply(s, regime), { input: i, familyExtra: 0 } as Scenario);
  return ownTax(end.input, regime) + end.familyExtra;
}

function best(i: TaxSavingInput, actions: Action[]): { regime: Regime; tax: number } {
  const n = run(i, actions, "new");
  const o = run(i, actions, "old");
  return o < n ? { regime: "old", tax: o } : { regime: "new", tax: n };
}

export interface Step {
  action: Action;
  amount: number;
  saving: number;
}

export interface Plan {
  taxNow: number;
  taxNewNow: number;
  taxOldNow: number;
  regime: Regime; // recommended once the chosen steps are done
  regimeSaving: number; // effect of switching alone; can be negative
  steps: Step[];
  extras: { action: Action; saving: number }[]; // not ticked: what each would add
  noEffect: Action[];
  taxAfter: number;
  totalSaving: number;
}

export function buildPlan(i: TaxSavingInput, selected: string[], actions = buildActions(i)): Plan {
  const taxNewNow = ownTax(i, "new");
  const taxOldNow = ownTax(i, "old");
  const taxNow = i.currentRegime === "new" ? taxNewNow : taxOldNow;

  // Drop ticked steps that do not lower tax once everything else is in place.
  let chosen = actions.filter((a) => selected.includes(a.id));
  for (const a of [...chosen].reverse()) {
    const without = chosen.filter((x) => x.id !== a.id);
    if (best(i, without).tax <= best(i, chosen).tax) chosen = without;
  }
  const end = best(i, chosen);
  // On a tie, stay with the current regime.
  const regime = run(i, chosen, i.currentRegime) === end.tax ? i.currentRegime : end.regime;

  const start = regime === "new" ? taxNewNow : taxOldNow;
  const done: Action[] = [];
  let last = start;
  const steps: Step[] = [];
  for (const a of chosen.filter((x) => x.regimes.includes(regime))) {
    done.push(a);
    const tax = run(i, done, regime);
    const amount = regime === "old" ? (a.amountOld ?? a.amount) : a.amount;
    steps.push({ action: a, amount, saving: last - tax });
    last = tax;
  }
  steps.sort((a, b) => b.saving - a.saving);

  const extras: Plan["extras"] = [];
  const noEffect: Action[] = [];
  for (const a of actions.filter((x) => !chosen.includes(x))) {
    // Include ticked steps dropped above: they may start to count alongside this one.
    const withIt = actions.filter((x) => selected.includes(x.id) || x.id === a.id);
    const saving = end.tax - best(i, withIt).tax;
    if (saving > 0) extras.push({ action: a, saving });
    else noEffect.push(a);
  }
  extras.sort((a, b) => b.saving - a.saving);

  return {
    taxNow,
    taxNewNow,
    taxOldNow,
    regime,
    regimeSaving: taxNow - start,
    steps,
    extras,
    noEffect,
    taxAfter: last,
    totalSaving: taxNow - last,
  };
}
