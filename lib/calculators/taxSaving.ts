// Tax Saving Check: compares both regimes, then works out which steps would
// lower tax on salary, business income and capital gains. Pure logic, no React.
// Verified Dec 2026 for Tax Year 2026-27 (Income-tax Act, 2025 and
// Income-tax Rules, 2026). Re-check after every Union Budget.
//
// Scope: resident individual, any income level. Tax maths is in incomeTax.ts.
// Assumptions: private-sector employer; "salary" excludes employer PF/NPS;
// one voucher meal a day, 22 days a month; parents and adult children have
// no salary income; capital losses entered can be set off this year.

import {
  EQUITY_LTCG_EXEMPTION,
  computeTax,
  type AgeBand,
  type Income,
  type Regime,
  type TaxBreakdown,
} from "@/lib/calculators/incomeTax";
import { STANDARD_DEDUCTION_SALARIED } from "@/lib/calculators/salary";
import { OLD_REGIME_STANDARD_DEDUCTION } from "@/lib/calculators/oldRegime";
import { computeHRAExemption } from "@/lib/calculators/hra";
import { SECTION_80C_LIMIT, SECTION_80CCD_1B_LIMIT } from "@/lib/calculators/section80c";
import { BASIC_LIMIT, ENHANCED_LIMIT, PRESUMPTIVE_RATE } from "@/lib/calculators/section44ada";

export type { AgeBand, Regime };
export type BusinessType = "none" | "business" | "profession" | "books";

export const HOUSE_REINVEST_LIMIT = 100000000;
export const GAIN_BOND_LIMIT = 5000000;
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
  dividend: number;
  otherIncome: number; // any other slab-rate income, e.g. net rent
  businessType: BusinessType;
  turnover: number; // turnover or gross receipts
  cashShare: number; // % received in cash
  actualProfit: number;
  declarePresumptive: boolean; // false once "declare actual profit" is applied
  equityStcg: number;
  equityLtcg: number;
  otherStcg: number; // taxed at slab rates
  houseLtcg: number; // residential house
  landLtcg: number; // land or non-residential building
  otherLtcg: number; // gold, unlisted shares and the rest
  houseLtcgIndexed: number; // 0 unless bought before 23 Jul 2024
  landLtcgIndexed: number;
  saleValueOther: number; // sale proceeds of land + other long-term assets
  shortLoss: number; // booked or brought forward
  longLoss: number;
  unrealisedShortLoss: number;
  unrealisedLongLoss: number;
  unrealisedEquityGain: number; // long-term
  donationFull: number; // 100%, no limit
  donationHalf: number; // 50%, within 10% of income
  donationPolitical: number;
  hasHuf: boolean;
  hufPropertyIncome: number; // belongs to the HUF but reported as yours
  hufOwnIncome: number;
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
  dividend: 0,
  otherIncome: 0,
  businessType: "none",
  turnover: 0,
  cashShare: 0,
  actualProfit: 0,
  declarePresumptive: true,
  equityStcg: 0,
  equityLtcg: 0,
  otherStcg: 0,
  houseLtcg: 0,
  landLtcg: 0,
  otherLtcg: 0,
  houseLtcgIndexed: 0,
  landLtcgIndexed: 0,
  saleValueOther: 0,
  shortLoss: 0,
  longLoss: 0,
  unrealisedShortLoss: 0,
  unrealisedLongLoss: 0,
  unrealisedEquityGain: 0,
  donationFull: 0,
  donationHalf: 0,
  donationPolitical: 0,
  hasHuf: false,
  hufPropertyIncome: 0,
  hufOwnIncome: 0,
};

// ---------------------------------------------------------------- tax

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Presumptive scheme (section 58): whether it applies and the deemed profit. */
export function presumptive(i: TaxSavingInput): { eligible: boolean; deemed: number; limit: number } {
  const turnover = pos(i.turnover);
  const cash = Math.min(100, pos(i.cashShare)) / 100;
  if (i.businessType === "business") {
    const limit = cash <= 0.05 ? 30000000 : 20000000;
    return { eligible: turnover <= limit, limit, deemed: turnover * (cash * 0.08 + (1 - cash) * 0.06) };
  }
  if (i.businessType === "profession") {
    const limit = cash <= 0.05 ? ENHANCED_LIMIT : BASIC_LIMIT;
    return { eligible: turnover <= limit, limit, deemed: turnover * PRESUMPTIVE_RATE };
  }
  return { eligible: false, limit: 0, deemed: 0 };
}

export function businessIncome(i: TaxSavingInput): number {
  if (i.businessType === "none") return 0;
  const p = presumptive(i);
  // A higher actual profit is the figure to declare.
  if (p.eligible && i.declarePresumptive) return Math.max(p.deemed, pos(i.actualProfit));
  return pos(i.actualProfit);
}

/** Capital gains after losses; losses go against the highest rate first. */
export function netGains(i: TaxSavingInput) {
  const g = {
    equityStcg: pos(i.equityStcg),
    otherStcg: pos(i.otherStcg),
    houseLtcg: pos(i.houseLtcg),
    landLtcg: pos(i.landLtcg),
    otherLtcg: pos(i.otherLtcg),
    equityLtcg: pos(i.equityLtcg),
  };
  const setOff = (loss: number, keys: (keyof typeof g)[]) => {
    for (const k of keys) {
      const u = Math.min(loss, g[k]);
      g[k] -= u;
      loss -= u;
    }
  };
  setOff(pos(i.longLoss), ["houseLtcg", "landLtcg", "otherLtcg", "equityLtcg"]);
  setOff(pos(i.shortLoss), ["otherStcg", "equityStcg", "houseLtcg", "landLtcg", "otherLtcg", "equityLtcg"]);
  return g;
}

/** The person's own tax for a year, under one regime. */
export function ownBreakdown(i: TaxSavingInput, regime: Regime): TaxBreakdown {
  const salary = pos(i.salary);
  const basic = Math.min(pos(i.basic), salary);
  const interest = pos(i.savingsInterest) + pos(i.otherInterest);
  const gains = netGains(i);
  // Employer NPS above the limit is taxable salary.
  const npsExcess = Math.max(0, pos(i.employerNps) - basic * EMPLOYER_NPS_RATE[regime]);
  const std = regime === "new" ? STANDARD_DEDUCTION_SALARIED : OLD_REGIME_STANDARD_DEDUCTION;
  const meals = Math.min(pos(i.mealBenefit), MEAL_ANNUAL_LIMIT);
  let slab =
    Math.max(0, salary + npsExcess - meals - std) +
    interest +
    pos(i.otherIncome) +
    pos(i.hufPropertyIncome) +
    businessIncome(i) +
    gains.otherStcg;
  let dividend = pos(i.dividend);

  if (regime === "old") {
    const hra = computeHRAExemption({
      basicAnnual: basic,
      hraReceivedAnnual: Math.min(pos(i.hraReceived), salary),
      rentPaidAnnual: pos(i.rentAnnual),
      isMetro: i.bigCity,
    }).exemptAnnual;
    slab = Math.max(0, slab - hra);

    // Deductions never reduce special-rate capital gains.
    const gross = slab + dividend;
    const senior = i.age !== "under60";
    let deductions =
      Math.min(pos(i.invested80C), SECTION_80C_LIMIT) +
      Math.min(pos(i.ownNps), SECTION_80CCD_1B_LIMIT) +
      Math.min(pos(i.healthSelf), senior ? 50000 : 25000) +
      Math.min(pos(i.healthParents), i.parentsSenior ? 50000 : 25000) +
      Math.min(pos(i.homeLoanInterest), HOME_LOAN_INTEREST_LIMIT) +
      pos(i.educationLoanInterest) +
      (senior ? Math.min(interest, 50000) : Math.min(pos(i.savingsInterest), 10000));
    // Rent deduction for people whose salary has no HRA.
    if (pos(i.hraReceived) === 0 && pos(i.rentAnnual) > 0) {
      const total = Math.max(0, gross - deductions);
      deductions += Math.max(0, Math.min(60000, total * 0.25, pos(i.rentAnnual) - total * 0.1));
    }
    const qualifyingLimit = Math.max(0, gross - deductions) * 0.1;
    deductions +=
      pos(i.donationFull) +
      Math.min(pos(i.donationHalf), qualifyingLimit) * 0.5 +
      pos(i.donationPolitical);

    const fromSlab = Math.min(slab, deductions);
    slab -= fromSlab;
    dividend = Math.max(0, dividend - (deductions - fromSlab));
  }

  const base: Income = {
    slab,
    dividend,
    equityStcg: gains.equityStcg,
    equityLtcg: gains.equityLtcg,
    otherLtcg: gains.otherLtcg + gains.houseLtcg + gains.landLtcg,
    indexedLtcg: 0,
  };
  let best = computeTax(base, regime, i.age);

  // Property bought before 23 Jul 2024 may use 20% with indexation if lower.
  for (const [plain, indexed, left] of [
    [pos(i.houseLtcg), pos(i.houseLtcgIndexed), gains.houseLtcg],
    [pos(i.landLtcg), pos(i.landLtcgIndexed), gains.landLtcg],
  ]) {
    if (!indexed || !plain || !left) continue;
    const scaled = (indexed * left) / plain;
    const trial = {
      ...base,
      otherLtcg: base.otherLtcg - left,
      indexedLtcg: base.indexedLtcg + scaled,
    };
    const tax = computeTax(trial, regime, i.age);
    if (tax.total < best.total) {
      best = tax;
      Object.assign(base, trial);
    }
  }
  return best;
}

export const ownTax = (i: TaxSavingInput, regime: Regime) => ownBreakdown(i, regime).total;

const plainIncome = (slab: number): Income => ({
  slab, dividend: 0, equityStcg: 0, equityLtcg: 0, otherLtcg: 0, indexedLtcg: 0,
});

/** Tax of a relative without salary income, under whichever regime is cheaper. */
export function relativeTax(income: number, senior: boolean, interest = 0): number {
  const age: AgeBand = senior ? "senior" : "under60";
  const oldDeduction = senior ? Math.min(interest, 50000) : 0;
  return Math.min(
    computeTax(plainIncome(pos(income)), "new", age).total,
    computeTax(plainIncome(Math.max(0, pos(income) - oldDeduction)), "old", age).total,
  );
}

export function hufTax(income: number): number {
  return Math.min(
    computeTax(plainIncome(pos(income)), "new", "under60", "huf").total,
    computeTax(plainIncome(pos(income)), "old", "under60", "huf").total,
  );
}

// ------------------------------------------------------------- actions

export type ActionKind = "salary" | "invest" | "portfolio" | "spend" | "family" | "reinvest" | "business";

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

  // ---- capital gains
  const raw = netGains(i);
  const gainsNow = Object.values(raw).reduce((t, n) => t + n, 0);
  const shortLoss = pos(i.unrealisedShortLoss);
  const longLoss = pos(i.unrealisedLongLoss);
  const longGains = raw.houseLtcg + raw.landLtcg + raw.otherLtcg + raw.equityLtcg;
  if ((shortLoss > 0 && gainsNow > 0) || (longLoss > 0 && longGains > 0)) {
    list.push({
      id: "harvestLoss",
      kind: "portfolio",
      title: "Sell loss-making investments to offset your gains",
      amount: Math.min(shortLoss + longLoss, gainsNow),
      regimes: ["new", "old"],
      when: BEFORE_MARCH,
      how: "Sell before the year ends. Short-term losses offset any capital gain; long-term losses offset only long-term gains.",
      proof: "Broker capital gains statement. File your return on time to carry unused losses forward.",
      catch: "Prices can move before you buy back, and trading costs apply. Sell only what you are willing to part with.",
      apply: (s) =>
        change(s, {
          shortLoss: s.input.shortLoss + shortLoss,
          longLoss: s.input.longLoss + longLoss,
          unrealisedShortLoss: 0,
          unrealisedLongLoss: 0,
        }),
    });
  }

  const bondEligible = raw.houseLtcg + raw.landLtcg;
  if (bondEligible > 0) {
    const amount = Math.min(bondEligible, GAIN_BOND_LIMIT);
    list.push({
      id: "gainBonds",
      kind: "reinvest",
      title: "Put property gains into capital gains bonds (section 85, old 54EC)",
      amount,
      regimes: ["new", "old"],
      when: "Within 6 months of the sale",
      how: "Invest the gain in notified bonds (REC, PFC, IRFC and others), up to ₹50 lakh.",
      proof: "Bond allotment certificate.",
      catch: "Locked for 5 years and the interest is taxable. Compare the return you give up with the tax saved.",
      apply: (s) => {
        const house = Math.min(amount, raw.houseLtcg);
        return change(s, reduceProperty(s.input, house, Math.min(amount - house, raw.landLtcg)));
      },
    });
  }

  if (raw.houseLtcg > 0) {
    const amount = Math.min(raw.houseLtcg, HOUSE_REINVEST_LIMIT);
    list.push({
      id: "newHouse",
      kind: "reinvest",
      title: "Reinvest your house sale gain in another home (section 82, old 54)",
      amount,
      regimes: ["new", "old"],
      when: "Buy 1 year before to 2 years after the sale, or build within 3 years",
      how: "Buy or build a residential house in India. Park unused money in a Capital Gains Account before your return due date.",
      proof: "Purchase deed or construction bills, and the account passbook.",
      catch: "Selling the new home within 3 years undoes the relief. Only worth it if you want the house.",
      apply: (s) => change(s, reduceProperty(s.input, amount, 0)),
    });
  }

  const nonHouse = raw.landLtcg + raw.otherLtcg + raw.equityLtcg;
  const proceeds = pos(i.saleValueOther);
  if (nonHouse > 0 && proceeds >= nonHouse) {
    const amount = Math.min(proceeds, HOUSE_REINVEST_LIMIT);
    const share = amount / proceeds;
    list.push({
      id: "houseFromOther",
      kind: "reinvest",
      title: "Use the full sale money to buy a home (section 86, old 54F)",
      amount,
      regimes: ["new", "old"],
      when: "Buy 1 year before to 2 years after the sale, or build within 3 years",
      how: "Reinvest the whole sale amount, not just the gain, in one residential house in India.",
      proof: "Purchase deed, sale statements, Capital Gains Account passbook.",
      catch: "Not allowed if you already own more than one house, and check with a CA before combining it with other house relief.",
      apply: (s) => {
        const g = netGains(s.input);
        return change(s, {
          landLtcg: g.landLtcg * (1 - share),
          landLtcgIndexed:
            s.input.landLtcg > 0 ? (s.input.landLtcgIndexed * g.landLtcg * (1 - share)) / s.input.landLtcg : 0,
          houseLtcgIndexed:
            s.input.houseLtcg > 0 ? (s.input.houseLtcgIndexed * g.houseLtcg) / s.input.houseLtcg : 0,
          otherLtcg: g.otherLtcg * (1 - share),
          equityLtcg: g.equityLtcg * (1 - share),
          houseLtcg: g.houseLtcg,
          equityStcg: g.equityStcg,
          otherStcg: g.otherStcg,
          shortLoss: 0,
          longLoss: 0,
        });
      },
    });
  }

  // ---- business
  const p = presumptive(i);
  if (p.eligible && pos(i.actualProfit) > 0 && pos(i.actualProfit) < p.deemed) {
    list.push({
      id: "actualProfit",
      kind: "business",
      title: "Declare your actual profit instead of the presumptive figure",
      amount: Math.round(p.deemed - pos(i.actualProfit)),
      regimes: ["new", "old"],
      when: "Keep books for the whole year",
      how: "Maintain books of account, get a tax audit where required and file the matching return.",
      proof: "Books, bills, bank statements and the audit report.",
      catch: "Audit fees and effort can exceed the saving. Leaving the scheme can bar a business from it for 5 years.",
      apply: (s) => change(s, { declarePresumptive: false }),
    });
  }

  // ---- HUF
  const moved = pos(i.hufPropertyIncome);
  if (i.hasHuf && moved > 0) {
    const extra = hufTax(pos(i.hufOwnIncome) + moved) - hufTax(i.hufOwnIncome);
    list.push({
      id: "huf",
      kind: "family",
      title: "Report HUF property income in the HUF's own return",
      amount: moved,
      regimes: ["new", "old"],
      when: "For income the HUF owns and receives",
      how: "Get the HUF a PAN and bank account, and have the income from ancestral, inherited or non-member-gifted property paid to it.",
      proof: "HUF deed, PAN, title or will showing the property belongs to the family.",
      catch: "Money or property you give your own HUF is still taxed as yours. The HUF's extra tax is already subtracted.",
      apply: (s) => ({
        input: { ...s.input, hufPropertyIncome: 0 },
        familyExtra: s.familyExtra + extra,
      }),
    });
  }

  return list;
}

/** Removes exempt amounts from house and land gains, after losses. */
function reduceProperty(i: TaxSavingInput, house: number, land: number): Partial<TaxSavingInput> {
  const g = netGains(i);
  const cut = (now: number, by: number, indexed: number, original: number) => {
    const left = Math.max(0, now - by);
    return { left, indexed: original > 0 ? (indexed * left) / original : 0 };
  };
  const h = cut(g.houseLtcg, house, pos(i.houseLtcgIndexed), pos(i.houseLtcg));
  const l = cut(g.landLtcg, land, pos(i.landLtcgIndexed), pos(i.landLtcg));
  return {
    ...g,
    houseLtcg: h.left,
    houseLtcgIndexed: h.indexed,
    landLtcg: l.left,
    landLtcgIndexed: l.indexed,
    shortLoss: 0,
    longLoss: 0,
  };
}

// -------------------------------------------------------------- result

/** Gains that could be booked tax-free now to lower tax in a later year. */
export function unusedEquityExemption(i: TaxSavingInput): number {
  return Math.min(pos(i.unrealisedEquityGain), Math.max(0, EQUITY_LTCG_EXEMPTION - netGains(i).equityLtcg));
}

export const DEFAULT_KINDS: ActionKind[] = ["salary", "invest", "portfolio"];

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
  // Removing one step can change what another is worth, so repeat until stable.
  for (let changed = true; changed; ) {
    changed = false;
    for (const a of [...chosen].reverse()) {
      const without = chosen.filter((x) => x.id !== a.id);
      if (best(i, without).tax <= best(i, chosen).tax) {
        chosen = without;
        changed = true;
      }
    }
  }
  const end = best(i, chosen);
  // On a tie, stay with the current regime.
  const regime = run(i, chosen, i.currentRegime) === end.tax ? i.currentRegime : end.regime;

  const start = regime === "new" ? taxNewNow : taxOldNow;
  const done: Action[] = [];
  let last = start;
  const steps: Step[] = [];
  // Family arrangements are valued last: what they save depends on the bracket
  // left after every other step.
  const ordered = [...chosen].sort((a, b) => Number(a.kind === "family") - Number(b.kind === "family"));
  for (const a of ordered.filter((x) => x.regimes.includes(regime))) {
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
