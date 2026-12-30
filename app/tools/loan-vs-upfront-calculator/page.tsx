"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  breakEvenReturn,
  compareLoanVsUpfront,
  emiAmount,
  type InvestType,
  type LoanKind,
  type LoanVsUpfrontInput,
  type Option,
  type TaxRegime,
} from "@/lib/calculators/loanVsUpfront";
import { formatINR } from "@/lib/calculators/salary";
import { FormulaBox } from "@/components/ToolArticle";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import FAQAccordion from "@/components/FAQAccordion";
import RelatedTools from "@/components/RelatedTools";
import Breadcrumb from "@/components/Breadcrumb";
import SliderField from "@/components/SliderField";
import InsightBanner from "@/components/InsightBanner";
import Tabs from "@/components/Tabs";

const DEFAULTS: Record<LoanKind, LoanVsUpfrontInput> = {
  home: { kind: "home", price: 8000000, money: 5000000, minDownPct: 20, loanRate: 8.5, years: 20, feePct: 0.5, invest: "fd", expReturn: 7, slab: 30, regime: "new", used80c: 0 },
  car: { kind: "car", price: 1200000, money: 1200000, minDownPct: 15, loanRate: 9.25, years: 5, feePct: 1, invest: "fd", expReturn: 7, slab: 30, regime: "new", used80c: 0 },
};

const LIMITS = {
  home: { price: [1000000, 50000000, 100000], money: [0, 50000000, 100000], years: [1, 30] },
  car: { price: [200000, 5000000, 25000], money: [0, 5000000, 25000], years: [1, 8] },
} as const;

const SLABS: Record<TaxRegime, number[]> = { new: [0, 5, 10, 15, 20, 25, 30], old: [0, 5, 20, 30] };

// Used for the chart when the return is taxed before it reaches the visitor.
const CHART_RETURNS = [4, 6, 8, 10, 12, 14];

const lakh = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  if (a >= 10000000) return `${sign}₹${(a / 10000000).toFixed(2)} Cr`;
  if (a >= 100000) return `${sign}₹${(a / 100000).toFixed(1)}L`;
  return `${sign}₹${Math.round(a / 1000)}k`;
};

function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <span className="text-sm font-medium text-ink block mb-1.5">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
              o.value === value
                ? "border-accent bg-accentTint text-accent"
                : "border-slate-300 bg-white text-charcoal/70 hover:border-accent"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs uppercase tracking-widest text-charcoal/50 font-body font-semibold pt-2">{children}</h2>;
}

function Line({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="ledger-row">
      <span className="label">{label}</span>
      <span className="fill" />
      <span className={`value ${tone ?? ""}`}>{value}</span>
    </div>
  );
}

function OptionCard({ title, o, win, showTaxSaved, showInvestTax }: { title: string; o: Option; win: boolean; showTaxSaved: boolean; showInvestTax: boolean }) {
  return (
    <div className={`card px-6 py-5 ${win ? "ring-2 ring-accent" : ""}`}>
      <h3 className="text-lg mb-2">{title}</h3>
      <Line label="Down payment" value={formatINR(o.downPayment)} />
      <Line label="Loan amount" value={formatINR(o.loan)} />
      <Line label="Processing fee" value={formatINR(o.fee)} />
      <Line label="Monthly EMI" value={formatINR(o.emi)} />
      <Line label="Total interest" value={formatINR(o.totalInterest)} tone={o.totalInterest > 0 ? "text-rust" : ""} />
      {showTaxSaved && <Line label="Home loan tax saved" value={formatINR(o.taxSaved)} tone={o.taxSaved > 0 ? "text-ledger" : ""} />}
      <Line label="Invested on day one" value={formatINR(o.investedAtStart)} />
      <Line label="Invested every month" value={formatINR(o.investedMonthly)} />
      {showInvestTax && <Line label="Tax on equity gains" value={formatINR(o.investmentTax)} tone={o.investmentTax > 0 ? "text-rust" : ""} />}
      <div className="border-t border-slate-200 mt-3 pt-3">
        <Line label="Investments at the end" value={formatINR(o.finalValue)} />
      </div>
    </div>
  );
}

export default function LoanVsUpfrontCalculatorPage() {
  const [forms, setForms] = useState(DEFAULTS);

  const calculator = (kind: LoanKind) => (
    <Calculator
      input={forms[kind]}
      onChange={(patch) => setForms((f) => ({ ...f, [kind]: { ...f[kind], ...patch } }))}
    />
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/" }, { label: "Loan vs Upfront Payment" }]} />
      <h1 className="text-3xl mb-2">Loan vs Upfront Payment Calculator</h1>
      <p className="text-charcoal/60 mb-4 max-w-xl">
        Buying a home or a car with money in hand? See whether paying more
        upfront or borrowing and staying invested leaves you richer.
      </p>
      <div className="callout-warn mb-10 max-w-xl">
        Keep an emergency fund aside before you decide, and enter only the
        money you can really spare. Returns on investments are not guaranteed.
      </div>

      <Tabs
        items={[
          { id: "home", label: "Home loan", content: calculator("home") },
          { id: "car", label: "Car loan", content: calculator("car") },
        ]}
      />

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "how-it-compares",
              label: "How the comparison works",
              content: (
                <>
                  <p>
                    Adding up interest alone always makes a loan look costly.
                    It ignores what the money you did not spend could earn. So
                    both options start with the same savings and the same
                    monthly budget, which is the EMI on the largest loan.
                  </p>
                  <p>
                    <strong>Paying as much as you can</strong> puts your savings
                    into the purchase. The monthly amount you no longer need for
                    EMI is invested. <strong>Paying the minimum</strong> borrows
                    the rest and invests your leftover savings on day one.
                  </p>
                  <FormulaBox>Gap = investments at the end (loan) − investments at the end (upfront)</FormulaBox>
                  <p>
                    The home or car is the same in both cases, so its resale
                    value or price rise cancels out.
                  </p>
                </>
              ),
            },
            {
              id: "tax",
              label: "Tax treatment",
              content: (
                <>
                  <p>
                    For a self-occupied home under the old regime, interest up
                    to ₹2,00,000 a year is deductible, and principal counts
                    towards the ₹1,50,000 limit (the old Section 80C, now
                    Section 123). The new regime gives neither. Car loans for
                    personal use get no deduction.
                  </p>
                  <p>
                    Interest from FDs and debt investments is taxed each year at
                    your slab rate plus 4% cess. Equity gains are taxed at 12.5%
                    plus cess above ₹1,25,000.
                  </p>
                </>
              ),
            },
            {
              id: "assumptions",
              label: "What is left out",
              content: (
                <p>
                  One slab rate is used for the whole loan, without surcharge or
                  rebate, and each loan year is treated as a tax year. Equity is
                  assumed to be sold once at the end, with all gains long-term.
                  Rented property, business-use cars, joint loans, loan
                  insurance, stamp duty and rate changes during the loan are not
                  covered. Treat the result as an estimate, not financial advice.
                </p>
              ),
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-2xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            {
              question: "My return is higher than the loan rate. Why can upfront payment still win?",
              answer:
                "Tax and fees reduce what you actually keep. A 9% FD return taxed at a 30% slab leaves about 6.2%, which is below an 8.5% loan. Compare the break-even return, not the headline rates.",
            },
            {
              question: "What is the break-even return?",
              answer:
                "It is the yearly return your investments must earn for both options to end level. Above it, the loan comes out ahead. Below it, paying more upfront does.",
            },
            {
              question: "Why don't you ask for the resale value of the car or home?",
              answer:
                "You own the same asset either way, so whatever it is worth later adds equally to both options and does not change the gap.",
            },
            {
              question: "What if I cannot pay the full price?",
              answer:
                "Enter the money you have. The upfront option pays as much as it can and borrows the balance.",
            },
            {
              question: "Should I prepay a loan I already have?",
              answer:
                "This calculator covers the choice at the time of purchase. It does not model prepaying a running loan, where the outstanding balance, remaining tenure and any charges matter.",
            },
          ]}
        />
      </div>

      <RelatedTools currentSlug="loan-vs-upfront-calculator" />
    </div>
  );
}

function Calculator({ input, onChange }: { input: LoanVsUpfrontInput; onChange: (patch: Partial<LoanVsUpfrontInput>) => void }) {
  const home = input.kind === "home";
  const limits = LIMITS[input.kind];

  const result = useMemo(() => compareLoanVsUpfront(input), [input]);
  const breakEven = useMemo(() => breakEvenReturn(input), [input]);
  const chart = useMemo(
    () =>
      CHART_RETURNS.map((r) => {
        const o = compareLoanVsUpfront({ ...input, expReturn: r });
        return { label: `${r}%`, gap: o.ok ? Math.round(o.difference) : 0 };
      }),
    [input]
  );

  const returnLabel = input.invest === "custom" ? "after-tax return" : "return before tax";

  let insight = "";
  if (breakEven.type === "rate")
    insight = `Break-even: the loan wins only if your money earns more than ${breakEven.rate.toFixed(1)}% a year (${returnLabel}). You entered ${input.expReturn}%.`;
  else if (breakEven.type === "loanAlways") insight = "With these numbers the loan comes out ahead even if your money earns nothing.";
  else if (breakEven.type === "upfrontAlways") insight = "With these numbers paying upfront comes out ahead even at a 40% yearly return.";

  const setRegime = (regime: TaxRegime) => {
    const slab = SLABS[regime].includes(input.slab) ? input.slab : input.slab > 5 ? 20 : 5;
    onChange({ regime, slab });
  };

  const minEmi = result.ok ? result.monthlyBudget : emiAmount((input.price * (100 - input.minDownPct)) / 100, input.loanRate, input.years * 12);
  const same = result.ok && Math.abs(result.upfront.downPayment - result.loan.downPayment) < 1;
  const upfrontWins = result.ok && result.difference < 0;
  const fullPayment = result.ok && result.upfront.loan < 1;
  const upfrontTitle = fullPayment ? "Pay in full" : "Pay as much as you can";

  return (
    <>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-10 mb-10">
        <div className="space-y-6 max-w-md">
          <GroupTitle>Purchase</GroupTitle>
          <SliderField label={home ? "Property price" : "Car on-road price"} value={input.price} onChange={(price) => onChange({ price })} suffix="₹" min={limits.price[0]} max={limits.price[1]} step={limits.price[2]} />
          <SliderField label="Money you have for this purchase" value={input.money} onChange={(money) => onChange({ money })} suffix="₹" min={limits.money[0]} max={limits.money[1]} step={limits.money[2]} />

          <GroupTitle>Loan</GroupTitle>
          <SliderField label="Minimum down payment" value={input.minDownPct} onChange={(minDownPct) => onChange({ minDownPct })} suffix="%" min={0} max={90} step={5} />
          <SliderField label="Interest rate" value={input.loanRate} onChange={(loanRate) => onChange({ loanRate })} suffix="% a year" min={0} max={18} step={0.05} />
          <SliderField label="Loan tenure" value={input.years} onChange={(years) => onChange({ years })} suffix="years" min={limits.years[0]} max={limits.years[1]} step={1} />
          <SliderField label="Processing fee" value={input.feePct} onChange={(feePct) => onChange({ feePct })} suffix="% of loan" min={0} max={3} step={0.05} />

          <GroupTitle>Your money</GroupTitle>
          <Choice<InvestType>
            label="Where would you invest it?"
            value={input.invest}
            onChange={(invest) => onChange({ invest })}
            options={[
              { value: "fd", label: "FD / debt" },
              { value: "equity", label: "Equity" },
              { value: "custom", label: "My after-tax rate" },
            ]}
          />
          <SliderField label={input.invest === "custom" ? "Expected return after tax" : "Expected return before tax"} value={input.expReturn} onChange={(expReturn) => onChange({ expReturn })} suffix="% a year" min={0} max={18} step={0.25} />
          {home && (
            <Choice<TaxRegime>
              label="Tax regime"
              value={input.regime}
              onChange={setRegime}
              options={[
                { value: "new", label: "New regime" },
                { value: "old", label: "Old regime" },
              ]}
            />
          )}
          <Choice<number>
            label="Your tax slab"
            value={input.slab}
            onChange={(slab) => onChange({ slab })}
            options={SLABS[home ? input.regime : "new"].map((s) => ({ value: s, label: `${s}%` }))}
          />
          {home && input.regime === "old" && (
            <SliderField label="80C limit already used (EPF, PPF etc.)" value={input.used80c} onChange={(used80c) => onChange({ used80c })} suffix="₹ / year" min={0} max={150000} step={5000} />
          )}
        </div>

        <div className="space-y-4" aria-live="polite">
          {!result.ok ? (
            <div className="callout-warn">
              You need at least <strong>{formatINR(result.needed)}</strong> for the
              minimum down payment{input.feePct > 0 ? " and processing fee" : ""}. Add
              to your money, lower the price or lower the minimum down payment.
            </div>
          ) : (
            <>
              <div className="hero-box">
                <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">
                  {same || Math.abs(result.difference) < 1 ? "Result" : upfrontWins ? "Paying upfront wins" : "Taking the bigger loan wins"}
                </p>
                <p className="font-display text-3xl text-ink">
                  {same || Math.abs(result.difference) < 1 ? "No difference" : `${formatINR(Math.abs(result.difference))} ahead`}
                </p>
                <p className="text-sm text-charcoal/60 mt-1">
                  {same
                    ? "Your money only covers the minimum down payment, so both options are the same."
                    : `after ${input.years} ${input.years === 1 ? "year" : "years"}, setting aside ${formatINR(minEmi)} a month either way`}
                </p>
              </div>
              <OptionCard title={upfrontTitle} o={result.upfront} win={!same && upfrontWins} showTaxSaved={home && input.regime === "old"} showInvestTax={input.invest === "equity"} />
              <OptionCard title="Pay the minimum down payment" o={result.loan} win={!same && result.difference > 0} showTaxSaved={home && input.regime === "old"} showInvestTax={input.invest === "equity"} />
            </>
          )}
        </div>
      </div>

      {result.ok && insight && (
        <div className="mb-10 max-w-2xl">
          <InsightBanner message={insight} />
        </div>
      )}

      {result.ok && !same && (
        <div className="max-w-2xl mb-20">
          <h2 className="text-xl mb-1">The gap at different returns</h2>
          <p className="text-sm text-charcoal/60">Above zero the loan is ahead; below zero paying upfront is ahead.</p>
          <div className="h-64 mt-4 mb-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" strokeOpacity={0.6} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} tickFormatter={lakh} width={64} />
                <Tooltip formatter={(v: number) => [lakh(Math.abs(v)), v >= 0 ? "Loan ahead" : "Upfront ahead"]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="gap" radius={[4, 4, 0, 0]}>
                  {chart.map((p) => (
                    <Cell key={p.label} fill={p.gap >= 0 ? "#6D28D9" : "#A78BFA"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="card-flat overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-charcoal/60">
                  <th className="px-4 py-2 font-medium">{input.invest === "custom" ? "Return after tax" : "Return before tax"}</th>
                  <th className="px-4 py-2 font-medium">Ahead</th>
                  <th className="px-4 py-2 font-medium text-right">By</th>
                </tr>
              </thead>
              <tbody>
                {chart.map((p) => (
                  <tr key={p.label} className="border-t border-slate-100">
                    <td className="px-4 py-2">{p.label}</td>
                    <td className="px-4 py-2">{p.gap >= 0 ? "Loan" : "Upfront"}</td>
                    <td className="px-4 py-2 text-right font-mono text-ink">{formatINR(Math.abs(p.gap))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
