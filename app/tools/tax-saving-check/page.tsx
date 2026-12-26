"use client";

import { useMemo, useState } from "react";
import ArticleWithTOC, { FormulaBox } from "@/components/ArticleWithTOC";
import Breadcrumb from "@/components/Breadcrumb";
import { Segmented } from "@/components/car-lease/controls";
import FAQAccordion from "@/components/FAQAccordion";
import RelatedTools from "@/components/RelatedTools";
import SliderField from "@/components/SliderField";
import StepFlow from "@/components/StepFlow";
import PlanResult from "@/components/tax-saving/PlanResult";
import { formatINR } from "@/lib/calculators/salary";
import {
  DEFAULT_INPUT,
  DEFAULT_KINDS,
  buildActions,
  buildPlan,
  ownBreakdown,
  presumptive,
  unusedEquityExemption,
  type AgeBand,
  type BusinessType,
  type TaxSavingInput,
} from "@/lib/calculators/taxSaving";

const STEPS = ["Income", "Pay and rent", "Business", "Capital gains", "Savings", "Family"];

export default function TaxSavingCheckPage() {
  const [input, setInput] = useState<TaxSavingInput>(DEFAULT_INPUT);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [ticks, setTicks] = useState<Record<string, boolean>>({});

  function set<K extends keyof TaxSavingInput>(key: K, value: TaxSavingInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }));
  }

  const actions = useMemo(() => buildActions(input), [input]);
  const plan = useMemo(() => {
    const selected = actions.filter((a) => ticks[a.id] ?? DEFAULT_KINDS.includes(a.kind)).map((a) => a.id);
    return buildPlan(input, selected, actions);
  }, [input, actions, ticks]);

  const money = (key: MoneyKey, label: string, hint?: string) => (
    <Field label={label} hint={hint} value={input[key]} onChange={(v) => set(key, v)} />
  );
  const yesNo = (key: FlagKey, label: string) => (
    <Choice
      label={label}
      value={input[key]}
      onChange={(v) => set(key, v)}
      options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]}
    />
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/" }, { label: "Tax Saving Check" }]} />
      <h1 className="text-3xl mb-2">Tax Saving Check</h1>
      <p className="text-charcoal/60 mb-4 max-w-xl">
        Six short steps, then a ranked plan showing how to pay less tax. No
        sign-up, no PAN, no call to book. Your answers stay in your browser.
      </p>
      <div className="callout-warn mb-10 max-w-xl">
        For residents at any income level, Tax Year 2026-27. The figures are
        filled with an example: replace them with yours and skip what does not apply.
      </div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-10 mb-12">
        <StepFlow
          steps={STEPS}
          current={step}
          onStep={setStep}
          onFinish={() => {
            setDone(true);
            setTimeout(() => document.getElementById("plan")?.scrollIntoView({ behavior: "smooth" }), 0);
          }}
          finishLabel="Show my plan"
        >
          {step === 0 && (
            <>
              <SliderField
                label="Gross salary (leave out employer PF and NPS)"
                value={input.salary}
                onChange={(v) => set("salary", v)}
                suffix="₹ / year"
                min={0}
                max={20000000}
                step={10000}
              />
              <SliderField
                label="Basic salary + DA (part of the above)"
                value={input.basic}
                onChange={(v) => set("basic", v)}
                suffix="₹ / year"
                min={0}
                max={10000000}
                step={10000}
              />
              {money("savingsInterest", "Savings account interest")}
              {money("otherInterest", "Interest from FDs, RDs and bonds")}
              {money("dividend", "Dividends")}
              {money("otherIncome", "Other taxable income", "For example net rent from a let-out house.")}
              <Choice<AgeBand>
                label="Your age"
                value={input.age}
                onChange={(v) => set("age", v)}
                options={[
                  { value: "under60", label: "Under 60" },
                  { value: "senior", label: "60 to 79" },
                  { value: "superSenior", label: "80+" },
                ]}
              />
              <Choice
                label="Regime your employer uses now"
                value={input.currentRegime}
                onChange={(v) => set("currentRegime", v)}
                options={[{ value: "new", label: "New / not sure" }, { value: "old", label: "Old" }]}
              />
            </>
          )}
          {step === 1 && (
            <>
              {money("hraReceived", "HRA in your salary", "Enter 0 if your salary has no HRA.")}
              {money("rentAnnual", "Rent you pay in a year")}
              <Choice
                label="City you live in"
                value={input.bigCity}
                onChange={(v) => set("bigCity", v)}
                options={[{ value: true, label: "One of the 8 below" }, { value: false, label: "Elsewhere" }]}
              />
              <p className="text-xs text-charcoal/50 !mt-2">
                Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune, Ahmedabad.
              </p>
              {money("employerNps", "Employer NPS contribution already in your CTC")}
              {money("mealBenefit", "Meal vouchers you already get, in a year")}
            </>
          )}
          {step === 2 && (
            <>
              <Choice<BusinessType>
                label="Business or professional income"
                value={input.businessType}
                onChange={(v) => set("businessType", v)}
                options={[
                  { value: "none", label: "None" },
                  { value: "business", label: "Small business" },
                  { value: "profession", label: "Profession" },
                  { value: "books", label: "I keep books" },
                ]}
              />
              <p className="text-xs text-charcoal/50 !mt-2">
                Small business and profession use the presumptive scheme (section 58). Professions
                means specified ones such as doctors, lawyers, engineers, architects and consultants.
              </p>
              {(input.businessType === "business" || input.businessType === "profession") && (
                <>
                  {money("turnover", "Turnover or gross receipts")}
                  <Field label="Share received in cash" suffix="%" value={input.cashShare}
                    onChange={(v) => set("cashShare", Math.min(100, v))} />
                  {money("actualProfit", "Your actual profit after expenses")}
                  {!presumptive(input).eligible && input.turnover > 0 && (
                    <div className="callout-warn">
                      This is above the presumptive limit, so your actual profit is used.
                    </div>
                  )}
                </>
              )}
              {input.businessType === "books" && money("actualProfit", "Net profit as per your books")}
            </>
          )}
          {step === 3 && (
            <>
              <p className="text-xs text-charcoal/50">
                Enter gains, not sale values, for this year. Skip anything that does not apply.
              </p>
              {money("equityStcg", "Short-term gain: listed shares and equity funds")}
              {money("equityLtcg", "Long-term gain: listed shares and equity funds")}
              {money("otherStcg", "Other short-term gains, including debt funds")}
              {money("houseLtcg", "Long-term gain: residential house")}
              {input.houseLtcg > 0 && money("houseLtcgIndexed", "Same gain with indexation", "Only if bought before 23 July 2024. Else leave 0.")}
              {money("landLtcg", "Long-term gain: land or other building")}
              {input.landLtcg > 0 && money("landLtcgIndexed", "Same gain with indexation", "Only if bought before 23 July 2024. Else leave 0.")}
              {money("otherLtcg", "Long-term gain: gold, unlisted shares, others")}
              {(input.landLtcg > 0 || input.otherLtcg > 0 || input.equityLtcg > 0) &&
                money("saleValueOther", "Total sale money from those non-house long-term assets")}
              {money("shortLoss", "Short-term capital losses (this year or carried forward)")}
              {money("longLoss", "Long-term capital losses (this year or carried forward)")}
              {money("unrealisedShortLoss", "Unsold investments: short-term loss you could book")}
              {money("unrealisedLongLoss", "Unsold investments: long-term loss you could book")}
              {money("unrealisedEquityGain", "Unsold shares and equity funds: long-term gain")}
            </>
          )}
          {step === 4 && (
            <>
              {money("invested80C", "80C: EPF (your share), PPF, ELSS, insurance, tuition, home loan principal")}
              {money("ownNps", "Your own NPS contribution")}
              {money("healthSelf", "Health insurance for you, spouse and children")}
              {money("healthParents", "Health insurance or medical bills you pay for parents")}
              {money("homeLoanInterest", "Home loan interest, for a house you live in")}
              {money("educationLoanInterest", "Education loan interest")}
              <p className="text-sm font-medium text-ink pt-2">Donations paid by bank, card or UPI</p>
              <p className="text-xs text-charcoal/50 !mt-1">These reduce tax only under the old regime.</p>
              {money("donationFull", "To national funds that allow 100%, such as PM's relief fund")}
              {money("donationHalf", "To approved charities (usually 50%)")}
              {money("donationPolitical", "To registered political parties or electoral trusts")}
            </>
          )}
          {step === 5 && (
            <>
              {yesNo("hasParents", "Include your parents in the plan?")}
              {input.hasParents && (
                <>
                  {yesNo("parentsSenior", "Are they 60 or older?")}
                  {money("parentsIncome", "Yearly taxable income of the lower-earning parent")}
                  {yesNo("parentsOwnHomeYouLiveIn", "Do you live in a house they own, without paying rent?")}
                </>
              )}
              {yesNo("hasAdultChild", "Do you have a child aged 18 or over?")}
              {input.hasAdultChild && money("adultChildIncome", "That child's yearly taxable income")}
              <Choice
                label="Children under 18 at school"
                value={input.minorChildren}
                onChange={(v) => set("minorChildren", v)}
                options={[{ value: 0, label: "None" }, { value: 1, label: "1" }, { value: 2, label: "2 or more" }]}
              />
              {yesNo("hasHuf", "Do you have an HUF, or can your family form one?")}
              {input.hasHuf && (
                <>
                  {money("hufPropertyIncome", "Income from ancestral or HUF property that you report as yours",
                    "Not money you gave the HUF yourself; that stays taxable as yours.")}
                  {money("hufOwnIncome", "Income the HUF already reports")}
                </>
              )}
            </>
          )}
        </StepFlow>

        <div className="lg:sticky lg:top-24 self-start card px-6 py-5">
          <p className="text-xs uppercase tracking-widest text-charcoal/40 font-medium mb-3">
            Your tax today, before any changes
          </p>
          {(["new", "old"] as const).map((r) => {
            const tax = ownBreakdown(input, r);
            return (
              <div key={r} className="mb-3">
                <div className="ledger-row">
                  <span className="label font-medium text-ink">{r === "new" ? "New regime" : "Old regime"}</span>
                  <span className="fill" />
                  <span className="value">{formatINR(tax.total)}</span>
                </div>
                {(tax.gainsTax > 0 || tax.surcharge > 0) && (
                  <p className="text-xs text-charcoal/50">
                    Slab {formatINR(tax.slabTax)} · Capital gains {formatINR(tax.gainsTax)} · Surcharge{" "}
                    {formatINR(tax.surcharge)} · Cess {formatINR(tax.cess)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {input.basic > input.salary && (
        <div className="callout-warn mb-8 max-w-2xl">Basic salary is higher than gross salary. Please check step 1.</div>
      )}
      <div id="plan" className="scroll-mt-24 max-w-2xl mb-20">
        {done && (
          <PlanResult
            plan={plan}
            currentRegime={input.currentRegime}
            hasBusiness={input.businessType !== "none"}
            hasGains={input.equityStcg + input.equityLtcg + input.otherStcg + input.houseLtcg + input.landLtcg + input.otherLtcg > 0}
            harvestable={unusedEquityExemption(input)}
            onToggle={(id, on) => setTicks((prev) => ({ ...prev, [id]: on }))}
          />
        )}
      </div>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "how-it-works",
              label: "How the plan is worked out",
              content: (
                <>
                  <p>
                    Your tax is calculated under both regimes, then again with
                    the ticked steps in place. Steps are counted together, so
                    the same rupee of saving is never counted twice.
                  </p>
                  <FormulaBox>
                    Saving = tax you pay today − (lower of new and old regime tax
                    after the steps + any extra tax a family member pays)
                  </FormulaBox>
                </>
              ),
            },
            {
              id: "gains-business",
              label: "Capital gains and business income",
              content: (
                <>
                  <p>
                    Listed shares and equity funds are taxed at 20% when held up to a year, and at
                    12.5% above ₹1.25 lakh a year when held longer. Other long-term gains are taxed at
                    12.5%. Surcharge on capital gains and dividends stops at 15%.
                  </p>
                  <p>
                    Under the presumptive scheme, profit is taken as 6% or 8% of business turnover, or
                    50% of professional receipts. If you earned more, declare the higher figure.
                  </p>
                </>
              ),
            },
            {
              id: "family",
              label: "Family arrangements",
              content: (
                <>
                  <p>
                    Income from money gifted to a parent or an adult child is
                    normally taxed in their hands. Gifts to a spouse or a minor
                    child do not work: that income is added back to the
                    parent&apos;s or spouse&apos;s own income.
                  </p>
                  <p>
                    A Hindu Undivided Family (for Hindu, Buddhist, Jain and Sikh families) is taxed
                    separately and gets no rebate. It helps only with property that truly belongs to the
                    family. Income from anything a member gives it is still taxed as the member&apos;s.
                  </p>
                  <p>
                    These arrangements must be real. The money has to change
                    hands for good, and rent has to be actually paid and
                    declared by the person receiving it.
                  </p>
                </>
              ),
            },
            {
              id: "assumptions",
              label: "What is assumed",
              content: (
                <p>
                  A private-sector employer, one voucher meal a day for 22 days
                  a month, relatives without salary income, and capital losses that
                  are eligible to be set off this year. Non-residents, crypto,
                  lottery and agricultural income, business losses and disability
                  deductions are not covered. If your salary has no HRA but you
                  pay rent, the old-regime rent deduction is applied on the
                  assumption that you own no home where you work. Estimates are
                  not tax advice.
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
              question: "Do you store what I type?",
              answer:
                "The calculation runs in your browser. This tool does not send or save your answers, and it never asks for your name or PAN.",
            },
            {
              question: "It is already late in the year. Can I still save?",
              answer:
                "Investments and insurance premiums paid by 31 March 2027 count for Tax Year 2026-27. Salary changes and rent only count for the months left, so their full value shows up from April 2027.",
            },
            {
              question: "Can I use the old regime if my employer deducted tax under the new one?",
              answer:
                "Without business income, you can generally choose your regime when you file your return on time. With business or professional income, opting for the old regime has its own form and deadline, and you can switch back only once.",
            },
            {
              question: "Will these limits stay the same next year?",
              answer:
                "Not necessarily. The Union Budget, usually presented in February, can change slabs and limits, so check again after it.",
            },
          ]}
        />
      </div>

      <RelatedTools currentSlug="tax-saving-check" />
    </div>
  );
}

type MoneyKey = {
  [K in keyof TaxSavingInput]: TaxSavingInput[K] extends number ? K : never;
}[keyof TaxSavingInput];
type FlagKey = {
  [K in keyof TaxSavingInput]: TaxSavingInput[K] extends boolean ? K : never;
}[keyof TaxSavingInput];

function Field({
  label,
  hint,
  suffix = "₹ / year",
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  suffix?: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink block mb-1.5">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          value={value || ""}
          placeholder="0"
          step={1000}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
        />
        <span className="text-xs text-charcoal/50 whitespace-nowrap">{suffix}</span>
      </span>
      {hint && <span className="block text-xs text-charcoal/50 mt-1">{hint}</span>}
    </label>
  );
}

function Choice<T extends string | number | boolean>({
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
      <Segmented label={label} value={value} options={options} onChange={onChange} />
    </div>
  );
}
