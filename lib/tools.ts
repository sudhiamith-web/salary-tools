export const CATEGORIES = [
  "Salary & Jobs",
  "Income Tax",
  "Capital Gains & Equity",
  "Investments & Loans",
  "PF, ESI & Compliance",
  "For HR & Payroll",
] as const;

export interface ToolMeta {
  slug: string;
  name: string;
  shortDesc: string;
  category: (typeof CATEGORIES)[number];
  keywords?: string; // extra search words that are not in the name or description
}

// Only LIVE tools belong here. Unbuilt/planned tools are tracked
// internally (roadmap), never shown to visitors as placeholders.
export const tools: ToolMeta[] = [
  {
    slug: "in-hand-salary-calculator",
    name: "In-Hand Salary Calculator",
    shortDesc: "Turn your CTC into a real monthly payslip breakup.",
    category: "Salary & Jobs",
    keywords: "take home ctc payslip net pay",
  },
  {
    slug: "offer-letter-comparator",
    name: "Offer Letter Comparator",
    shortDesc: "Two job offers side by side: real in-hand pay and 3-year cash.",
    category: "Salary & Jobs",
    keywords: "job offer compare ctc joining bonus switch",
  },
  {
    slug: "notice-period-buyout-calculator",
    name: "Notice Period Buyout Calculator",
    shortDesc: "Recovery if you leave early, leave offset and the gross-up to ask for.",
    category: "Salary & Jobs",
    keywords: "resign resignation notice pay recovery relieving fnf",
  },
  {
    slug: "city-salary-converter",
    name: "City Salary Converter",
    shortDesc: "The pay you need in another city to save the same each month.",
    category: "Salary & Jobs",
    keywords: "ppp cost of living relocation move bangalore mumbai pune",
  },
  {
    slug: "labour-codes-simulator",
    name: "Labour Codes Transition Simulator",
    shortDesc: "What the 50% wage rule does to your take-home, PF and gratuity.",
    category: "Salary & Jobs",
    keywords: "50% wage rule new labour code take home",
  },
  {
    slug: "hra-exemption-calculator",
    name: "HRA Exemption Calculator",
    shortDesc: "How much of your HRA is actually tax-free.",
    category: "Salary & Jobs",
    keywords: "house rent allowance",
  },
  {
    slug: "car-lease-tax-calculator",
    name: "Car Lease Tax Benefit Calculator",
    shortDesc: "Tax saved on a company car lease, buy-back tax, and lease vs buy.",
    category: "Salary & Jobs",
    keywords: "company car perquisite",
  },
  {
    slug: "gratuity-calculator",
    name: "Gratuity Calculator",
    shortDesc: "What you're owed after 1-5+ years of service.",
    category: "Salary & Jobs",
  },
  {
    slug: "retirement-benefits-calculator",
    name: "Retirement Benefits & Deductions Calculator",
    shortDesc: "PF, EPS, NPS, gratuity, ESI, LWF and PT: what you pay and what comes back.",
    category: "Salary & Jobs",
    keywords: "pf eps nps gratuity",
  },
  {
    slug: "tax-saving-check",
    name: "Tax Saving Check",
    shortDesc: "Salary, business, capital gains, HUF: a ranked plan to pay less tax.",
    category: "Income Tax",
    keywords: "save tax huf deductions",
  },
  {
    slug: "old-vs-new-regime-calculator",
    name: "Old vs New Tax Regime Calculator",
    shortDesc: "See your exact tax under both regimes, side by side.",
    category: "Income Tax",
    keywords: "tax regime slabs",
  },
  {
    slug: "tds-calculator",
    name: "TDS on Salary Calculator",
    shortDesc: "Estimate monthly TDS withheld from your salary.",
    category: "Income Tax",
    keywords: "form 16 tax deducted",
  },
  {
    slug: "advance-tax-calculator",
    name: "Advance Tax Calculator",
    shortDesc: "Check your quarterly installments and 234B/234C penalties.",
    category: "Income Tax",
  },
  {
    slug: "section-80c-planner",
    name: "Section 80C Tax Planner",
    shortDesc: "Track your ₹1.5L limit and see real tax saved.",
    category: "Income Tax",
    keywords: "ppf elss deduction",
  },
  {
    slug: "section-80d-calculator",
    name: "Section 80D Health Insurance Calculator",
    shortDesc: "Self/family and parents brackets, tax saved.",
    category: "Income Tax",
    keywords: "health insurance mediclaim",
  },
  {
    slug: "freelancer-tax-calculator",
    name: "Freelancer Tax Calculator (44ADA)",
    shortDesc: "Presumptive taxation for specified professionals.",
    category: "Income Tax",
    keywords: "consultant presumptive 44ada",
  },
  {
    slug: "salary-vs-freelance-calculator",
    name: "Salary vs Freelance Tax Comparison",
    shortDesc: "Same amount, salaried CTC vs freelance take-home.",
    category: "Income Tax",
  },
  {
    slug: "esop-rsu-vesting-planner",
    name: "ESOP & RSU Vesting Planner",
    shortDesc: "Four-year cashflow: cash needed, tax at both stages, what you keep.",
    category: "Capital Gains & Equity",
    keywords: "stock options shares vesting schedule startup",
  },
  {
    slug: "esop-tax-calculator",
    name: "ESOP Tax Calculator",
    shortDesc: "Exercise perquisite plus capital gains at sale.",
    category: "Capital Gains & Equity",
    keywords: "stock options exercise perquisite",
  },
  {
    slug: "rsu-tax-calculator",
    name: "US Stocks & RSU Tax Calculator",
    shortDesc: "Foreign RSU vesting, forex rules, Schedule FA.",
    category: "Capital Gains & Equity",
    keywords: "foreign us stocks schedule fa",
  },
  {
    slug: "ltcg-calculator",
    name: "LTCG Calculator",
    shortDesc: "Long-term capital gains tax on equity, 12.5%.",
    category: "Capital Gains & Equity",
  },
  {
    slug: "stcg-calculator",
    name: "STCG Calculator",
    shortDesc: "Short-term capital gains tax on equity, 20%.",
    category: "Capital Gains & Equity",
  },
  {
    slug: "salary-capital-gains-calculator",
    name: "Salary + Capital Gains Tax Calculator",
    shortDesc: "Combined tax across salary and equity gains.",
    category: "Capital Gains & Equity",
  },
  {
    slug: "property-capital-gains-calculator",
    name: "Property Capital Gains Tax Calculator",
    shortDesc: "Grandfathering choice, indexation, Section 54/54EC.",
    category: "Capital Gains & Equity",
    keywords: "house flat land sale 54ec",
  },
  {
    slug: "indexation-calculator",
    name: "Indexation Calculator (CII)",
    shortDesc: "Look up CII values and your indexed cost of acquisition.",
    category: "Capital Gains & Equity",
  },
  {
    slug: "loan-vs-upfront-calculator",
    name: "Loan vs Upfront Payment Calculator",
    shortDesc: "Home or car: pay more now, or borrow and stay invested?",
    category: "Investments & Loans",
    keywords: "home car loan emi down payment prepay",
  },
  {
    slug: "epf-vpf-ppf-nps-mutual-fund-calculator",
    name: "EPF vs VPF vs PPF vs NPS vs Mutual Fund",
    shortDesc: "Compare all five after tax, old or new regime.",
    category: "Investments & Loans",
    keywords: "sip retirement saving",
  },
  {
    slug: "epf-wage-ceiling-calculator",
    name: "EPF Wage Ceiling Calculator",
    shortDesc: "₹15,000 → ₹25,000 ceiling: contribution, coverage & cost impact.",
    category: "PF, ESI & Compliance",
  },
  {
    slug: "esi-calculator",
    name: "ESI Calculator & Benefits",
    shortDesc: "Check ESI coverage under the Labour Code wage rule and what ESI covers.",
    category: "PF, ESI & Compliance",
  },
  {
    slug: "minimum-wage-checker",
    name: "Minimum Wage Checker",
    shortDesc: "Check a salary against your state's minimum wage, incl. the 50% rule.",
    category: "PF, ESI & Compliance",
  },
  {
    slug: "lwf-calculator",
    name: "LWF Calculator",
    shortDesc: "Labour Welfare Fund cost by state: deductions, employer share, due dates.",
    category: "PF, ESI & Compliance",
  },
  {
    slug: "lwf-benefits",
    name: "Labour Welfare Fund Benefits",
    shortDesc: "What your LWF deduction funds and how to apply for the schemes.",
    category: "PF, ESI & Compliance",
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
    keywords: "fnf leave encashment exit",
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
];

/** Every word typed must appear in the tool's name, description, category or keywords. Name matches come first. */
export function searchTools(query: string): ToolMeta[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const inName = (t: ToolMeta) => words.filter((w) => t.name.toLowerCase().includes(w)).length;
  return tools
    .filter((t) => {
      const hay = `${t.name} ${t.shortDesc} ${t.category} ${t.keywords ?? ""}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => inName(b) - inName(a));
}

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
