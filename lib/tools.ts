export interface ToolMeta {
  slug: string;
  name: string;
  shortDesc: string;
  category: "Salary & Tax" | "Compliance & PF" | "Investor Tax & Money" | "For HR & Payroll";
}

// Only LIVE tools belong here. Unbuilt/planned tools are tracked
// internally (roadmap), never shown to visitors as placeholders.
export const tools: ToolMeta[] = [
  {
    slug: "tax-saving-check",
    name: "Tax Saving Check",
    shortDesc: "Salary, business, capital gains, HUF: a ranked plan to pay less tax.",
    category: "Salary & Tax",
  },
  {
    slug: "in-hand-salary-calculator",
    name: "In-Hand Salary Calculator",
    shortDesc: "Turn your CTC into a real monthly payslip breakup.",
    category: "Salary & Tax",
  },
  {
    slug: "offer-letter-comparator",
    name: "Offer Letter Comparator",
    shortDesc: "Two job offers side by side: real in-hand pay and 3-year cash.",
    category: "Salary & Tax",
  },
  {
    slug: "labour-codes-simulator",
    name: "Labour Codes Transition Simulator",
    shortDesc: "What the 50% wage rule does to your take-home, PF and gratuity.",
    category: "Salary & Tax",
  },
  {
    slug: "hra-exemption-calculator",
    name: "HRA Exemption Calculator",
    shortDesc: "How much of your HRA is actually tax-free.",
    category: "Salary & Tax",
  },
  {
    slug: "old-vs-new-regime-calculator",
    name: "Old vs New Tax Regime Calculator",
    shortDesc: "See your exact tax under both regimes, side by side.",
    category: "Salary & Tax",
  },
  {
    slug: "gratuity-calculator",
    name: "Gratuity Calculator",
    shortDesc: "What you're owed after 1-5+ years of service.",
    category: "Salary & Tax",
  },
  {
    slug: "retirement-benefits-calculator",
    name: "Retirement Benefits & Deductions Calculator",
    shortDesc: "PF, EPS, NPS, gratuity, ESI, LWF and PT: what you pay and what comes back.",
    category: "Salary & Tax",
  },
  {
    slug: "advance-tax-calculator",
    name: "Advance Tax Calculator",
    shortDesc: "Check your quarterly installments and 234B/234C penalties.",
    category: "Salary & Tax",
  },
  {
    slug: "tds-calculator",
    name: "TDS on Salary Calculator",
    shortDesc: "Estimate monthly TDS withheld from your salary.",
    category: "Salary & Tax",
  },
  {
    slug: "section-80c-planner",
    name: "Section 80C Tax Planner",
    shortDesc: "Track your ₹1.5L limit and see real tax saved.",
    category: "Salary & Tax",
  },
  {
    slug: "section-80d-calculator",
    name: "Section 80D Health Insurance Calculator",
    shortDesc: "Self/family and parents brackets, tax saved.",
    category: "Salary & Tax",
  },
  {
    slug: "ltcg-calculator",
    name: "LTCG Calculator",
    shortDesc: "Long-term capital gains tax on equity, 12.5%.",
    category: "Salary & Tax",
  },
  {
    slug: "stcg-calculator",
    name: "STCG Calculator",
    shortDesc: "Short-term capital gains tax on equity, 20%.",
    category: "Salary & Tax",
  },
  {
    slug: "freelancer-tax-calculator",
    name: "Freelancer Tax Calculator (44ADA)",
    shortDesc: "Presumptive taxation for specified professionals.",
    category: "Salary & Tax",
  },
  {
    slug: "salary-vs-freelance-calculator",
    name: "Salary vs Freelance Tax Comparison",
    shortDesc: "Same amount, salaried CTC vs freelance take-home.",
    category: "Salary & Tax",
  },
  {
    slug: "property-capital-gains-calculator",
    name: "Property Capital Gains Tax Calculator",
    shortDesc: "Grandfathering choice, indexation, Section 54/54EC.",
    category: "Salary & Tax",
  },
  {
    slug: "indexation-calculator",
    name: "Indexation Calculator (CII)",
    shortDesc: "Look up CII values and your indexed cost of acquisition.",
    category: "Salary & Tax",
  },
  {
    slug: "esop-tax-calculator",
    name: "ESOP Tax Calculator",
    shortDesc: "Exercise perquisite plus capital gains at sale.",
    category: "Salary & Tax",
  },
  {
    slug: "salary-capital-gains-calculator",
    name: "Salary + Capital Gains Tax Calculator",
    shortDesc: "Combined tax across salary and equity gains.",
    category: "Salary & Tax",
  },
  {
    slug: "rsu-tax-calculator",
    name: "US Stocks & RSU Tax Calculator",
    shortDesc: "Foreign RSU vesting, forex rules, Schedule FA.",
    category: "Salary & Tax",
  },
  {
    slug: "epf-wage-ceiling-calculator",
    name: "EPF Wage Ceiling Calculator",
    shortDesc: "₹15,000 → ₹25,000 ceiling: contribution, coverage & cost impact.",
    category: "Compliance & PF",
  },
  {
    slug: "esi-calculator",
    name: "ESI Calculator & Benefits",
    shortDesc: "Check ESI coverage under the Labour Code wage rule and what ESI covers.",
    category: "Compliance & PF",
  },
  {
    slug: "minimum-wage-checker",
    name: "Minimum Wage Checker",
    shortDesc: "Check a salary against your state's minimum wage, incl. the 50% rule.",
    category: "Compliance & PF",
  },
  {
    slug: "lwf-calculator",
    name: "LWF Calculator",
    shortDesc: "Labour Welfare Fund cost by state: deductions, employer share, due dates.",
    category: "Compliance & PF",
  },
  {
    slug: "lwf-benefits",
    name: "Labour Welfare Fund Benefits",
    shortDesc: "What your LWF deduction funds and how to apply for the schemes.",
    category: "Compliance & PF",
  },
  {
    slug: "epf-vpf-ppf-nps-mutual-fund-calculator",
    name: "EPF vs VPF vs PPF vs NPS vs Mutual Fund",
    shortDesc: "Compare all five after tax, old or new regime.",
    category: "Investor Tax & Money",
  },
  {
    slug: "loan-vs-upfront-calculator",
    name: "Loan vs Upfront Payment Calculator",
    shortDesc: "Home or car: pay more now, or borrow and stay invested?",
    category: "Investor Tax & Money",
  },
  {
    slug: "labour-code-salary-structure-checker",
    name: "Labour Code Salary Structure Checker",
    shortDesc: "Test a CTC against the 50% wage rule; PF and gratuity impact.",
    category: "For HR & Payroll",
  },
  {
    slug: "full-and-final-settlement-calculator",
    name: "Full & Final Settlement Calculator",
    shortDesc: "Final pay, leave encashment, gratuity, recoveries and due date.",
    category: "For HR & Payroll",
  },
  {
    slug: "statutory-bonus-calculator",
    name: "Statutory Bonus Calculator",
    shortDesc: "₹21,000 eligibility, 8.33%–20% bonus and the payment deadline.",
    category: "For HR & Payroll",
  },
  {
    slug: "payroll-compliance-calendar",
    name: "Payroll Compliance Calendar",
    shortDesc: "PF, ESI, TDS, PT and LWF due dates by state, with .ics export.",
    category: "For HR & Payroll",
  },
  {
    slug: "salary-increment-planner",
    name: "Salary Increment Planner",
    shortDesc: "Merit matrix, budget vs plan, and extra PF and gratuity cost.",
    category: "For HR & Payroll",
  },

  {
    slug: "car-lease-tax-calculator",
    name: "Car Lease Tax Benefit Calculator",
    shortDesc: "Tax saved on a company car lease, buy-back tax, and lease vs buy.",
    category: "Salary & Tax",
  },

];

// Same-category tools first, then the rest, so compliance tools link to each
// other and salary/tax tools keep showing salary/tax tools.
export function relatedTools(currentSlug: string, count = 3): ToolMeta[] {
  const current = tools.find((t) => t.slug === currentSlug);
  const others = tools.filter((t) => t.slug !== currentSlug);
  if (!current) return others.slice(0, count);
  const same = others.filter((t) => t.category === current.category);
  const rest = others.filter((t) => t.category !== current.category);
  return [...same, ...rest].slice(0, count);
}
