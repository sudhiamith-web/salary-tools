"use client";

import { useEffect, useMemo, useState } from "react";
import { CITIES, evaluateOffer, type City, type Offer, type OfferResult, type PfMode, type Regime } from "@/lib/calculators/offerCompare";
import { formatINR } from "@/lib/calculators/salary";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import Breadcrumb from "@/components/Breadcrumb";
import FAQAccordion from "@/components/FAQAccordion";
import InsightBanner from "@/components/InsightBanner";
import RelatedTools from "@/components/RelatedTools";
import { FormulaBox } from "@/components/ToolArticle";

type Id = "a" | "b";

const SAMPLE: Record<Id, Offer> = {
  a: { name: "Offer A (Current / Startup)", ctc: 2400000, fixed: 2000000, varPct: 10, varPayout: 80, joining: 100000, clawback: 1, esop: 200000, buyout: 0, pfMode: "cap", city: "mhka", pfInFixed: true },
  b: { name: "Offer B (New Offer)", ctc: 2800000, fixed: 2300000, varPct: 12, varPayout: 85, joining: 200000, clawback: 1, esop: 150000, buyout: 100000, pfMode: "full", city: "mhka", pfInFixed: true },
};

const NUMBER_KEYS = ["ctc", "fixed", "varPct", "varPayout", "joining", "clawback", "esop", "buyout"] as const;

const lakh = (n: number) => `${n < 0 ? "-" : ""}₹${(Math.abs(n) / 100000).toFixed(2)}L`;

const SEGMENTS = [
  { key: "fixed", label: "Fixed pay, after tax", cls: "bg-accentDark" },
  { key: "variable", label: "Variable, after tax", cls: "bg-accent" },
  { key: "bonus", label: "Joining + buyout, after tax", cls: "bg-accentLight" },
  { key: "esop", label: "ESOP / RSU, before tax", cls: "bg-gold" },
  { key: "deductions", label: "Tax + your PF + PT", cls: "bg-rust" },
] as const;

/** Reads a shared link. Anything malformed is ignored and the sample value stays. */
function fromQuery(search: string) {
  const q = new URLSearchParams(search);
  const read = (id: Id): Offer => {
    const o: Offer = { ...SAMPLE[id] };
    const get = (k: string) => q.get(`${id}_${k}`);
    for (const k of NUMBER_KEYS) {
      const v = get(k);
      if (v !== null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0) o[k] = Number(v);
    }
    const name = get("name");
    if (name !== null) o.name = name.slice(0, 60);
    const pf = get("pfMode");
    if (pf === "cap" || pf === "full") o.pfMode = pf;
    const city = get("city");
    if (city && Object.prototype.hasOwnProperty.call(CITIES, city)) o.city = city as City;
    const inFixed = get("pfInFixed");
    if (inFixed !== null) o.pfInFixed = inFixed === "1";
    return o;
  };
  const od = Number(q.get("od"));
  return {
    offers: { a: read("a"), b: read("b") },
    regime: (q.get("r") === "old" ? "old" : "new") as Regime,
    deductions: q.has("od") && Number.isFinite(od) && od >= 0 ? od : 200000,
  };
}

const inputCls = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";
const selectCls = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";
const buttonCls = "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent";

function NumberField({ label, value, onChange, step = 10000, hint }: { label: string; value: number; onChange: (v: number) => void; step?: number; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink block mb-1.5">{label}</span>
      <input type="number" min={0} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className={inputCls} />
      {hint && <span className="block text-xs text-charcoal/50 mt-1">{hint}</span>}
    </label>
  );
}

function OfferForm({ id, offer, set }: { id: Id; offer: Offer; set: (patch: Partial<Offer>) => void }) {
  const letter = id.toUpperCase();
  return (
    <section className="card px-5 py-5" aria-label={`Offer ${letter} inputs`}>
      <div className="flex items-center gap-3 mb-4">
        <span className="rounded-full bg-accentTint px-3 py-1 text-xs font-semibold text-accent whitespace-nowrap">Offer {letter}</span>
        <input aria-label={`Offer ${letter} name`} value={offer.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} className={selectCls} />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <NumberField label="Total annual CTC (₹)" value={offer.ctc} onChange={(ctc) => set({ ctc })} step={50000} hint="For reference only" />
        <NumberField label="Fixed pay (₹ a year)" value={offer.fixed} onChange={(fixed) => set({ fixed })} step={25000} hint="Without variable pay" />
        <NumberField label="Variable (% of fixed)" value={offer.varPct} onChange={(varPct) => set({ varPct })} step={1} />
        <NumberField label="Expected payout (%)" value={offer.varPayout} onChange={(varPayout) => set({ varPayout })} step={5} />
        <NumberField label="Joining bonus (₹)" value={offer.joining} onChange={(joining) => set({ joining })} step={25000} />
        <label className="block">
          <span className="text-sm font-medium text-ink block mb-1.5">Bonus clawback</span>
          <select value={offer.clawback} onChange={(e) => set({ clawback: Number(e.target.value) })} className={selectCls}>
            <option value={0}>None</option>
            <option value={1}>1 year</option>
            <option value={2}>2 years</option>
          </select>
        </label>
        <NumberField label="ESOP / RSU a year (₹)" value={offer.esop} onChange={(esop) => set({ esop })} step={25000} />
        <NumberField label="Notice buyout paid to you (₹)" value={offer.buyout} onChange={(buyout) => set({ buyout })} hint="Enter 0 if it only repays your old employer" />
        <label className="block">
          <span className="text-sm font-medium text-ink block mb-1.5">Your PF</span>
          <select value={offer.pfMode} onChange={(e) => set({ pfMode: e.target.value as PfMode })} className={selectCls}>
            <option value="cap">12% up to ₹25,000 a month</option>
            <option value="full">12% of full Basic</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium text-ink block mb-1.5">Work city (Professional Tax)</span>
          <select value={offer.city} onChange={(e) => set({ city: e.target.value as City })} className={selectCls}>
            {Object.entries(CITIES).map(([key, c]) => (
              <option key={key} value={key}>{`${c.label} (₹${c.annualPt.toLocaleString("en-IN")} a year)`}</option>
            ))}
          </select>
        </label>
        <label className="flex items-start gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={offer.pfInFixed} onChange={(e) => set({ pfInFixed: e.target.checked })} className="mt-1 accent-accent" />
          Employer PF and gratuity (4.81% of Basic) are inside the fixed pay
        </label>
      </div>
    </section>
  );
}

function downloadPng(offers: Record<Id, Offer>, results: Record<Id, OfferResult>, regime: Regime) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 500;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = (value: string, x: number, y: number, color: string, font: string, width = 280) => {
    ctx.fillStyle = color;
    ctx.font = `${font} sans-serif`;
    ctx.fillText(value, x, y, width);
  };
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 960, 500);
  text("SALARY-TOOLS.COM  •  FY 2026-27 OFFER COMPARISON", 48, 56, "#A78BFA", "bold 16px", 860);
  text("Offer Letter Comparator Summary", 48, 98, "#ffffff", "bold 30px", 860);
  text(offers.a.name, 360, 150, "#A78BFA", "bold 16px");
  text(offers.b.name, 660, 150, "#A78BFA", "bold 16px", 260);
  const { a, b } = results;
  const rows: [string, string, string][] = [
    ["Stated CTC", lakh(offers.a.ctc), lakh(offers.b.ctc)],
    ["Monthly in-hand (fixed)", formatINR(a.monthlyInHand), formatINR(b.monthlyInHand)],
    ["Year 1 net cash", lakh(a.netY1), lakh(b.netY1)],
    ["3-year net cash", lakh(a.net3), lakh(b.net3)],
    ["3-year total with ESOPs", lakh(a.total3), lakh(b.total3)],
  ];
  rows.forEach(([label, va, vb], i) => {
    const y = 195 + i * 45;
    text(label, 48, y, "#CBD5E1", "18px");
    text(va, 360, y, "#ffffff", "18px");
    text(vb, 660, y, "#ffffff", "18px");
  });
  const diff = b.net3 - a.net3;
  const verdict = Math.abs(diff) < 1000 ? "3-year net cash is nearly identical" : `More 3-year net cash: ${diff > 0 ? offers.b.name : offers.a.name}, by ${lakh(Math.abs(diff))}`;
  text(verdict, 48, 435, "#ffffff", "bold 20px", 860);
  text(`Regime: ${regime === "new" ? "New" : "Old"}  •  Estimates only`, 48, 470, "#9CA3AF", "14px", 860);
  const link = document.createElement("a");
  link.download = "offer-comparison-salary-tools.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

const REFERENCE_PAY = [1000000, 1275000, 1500000, 2000000, 3000000];

export default function OfferComparator() {
  const [offers, setOffers] = useState(SAMPLE);
  const [regime, setRegime] = useState<Regime>("new");
  const [deductions, setDeductions] = useState(200000);
  const [notice, setNotice] = useState("");

  // A shared link carries the inputs in the query string.
  useEffect(() => {
    if (!window.location.search) return;
    const s = fromQuery(window.location.search);
    setOffers(s.offers);
    setRegime(s.regime);
    setDeductions(s.deductions);
  }, []);

  const results = useMemo(
    () => ({ a: evaluateOffer(offers.a, regime, deductions), b: evaluateOffer(offers.b, regime, deductions) }),
    [offers, regime, deductions]
  );
  const { a, b } = results;
  const nameA = offers.a.name.trim() || "Offer A";
  const nameB = offers.b.name.trim() || "Offer B";

  const set = (id: Id) => (patch: Partial<Offer>) => setOffers((o) => ({ ...o, [id]: { ...o[id], ...patch } }));

  const share = async () => {
    const q = new URLSearchParams({ r: regime, od: String(deductions) });
    (["a", "b"] as Id[]).forEach((id) => {
      Object.entries(offers[id]).forEach(([k, v]) => q.set(`${id}_${k}`, typeof v === "boolean" ? (v ? "1" : "0") : String(v)));
    });
    const url = `${window.location.origin}${window.location.pathname}?${q}`;
    window.history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied. It contains the salary figures you entered.");
    } catch {
      setNotice("The link is now in your address bar. It contains the salary figures you entered.");
    }
  };

  const reset = () => {
    setOffers(SAMPLE);
    setRegime("new");
    setDeductions(200000);
    setNotice("");
    window.history.replaceState(null, "", window.location.pathname);
  };

  const diff3 = b.net3 - a.net3;
  const tie = Math.abs(diff3) < 1000;
  const winner = diff3 > 0 ? { name: nameB, offer: offers.b } : { name: nameA, offer: offers.a };

  let insight = "";
  const diffTotal = b.total3 - a.total3;
  if (!tie && Math.abs(diffTotal) >= 1000 && Math.sign(diffTotal) !== Math.sign(diff3))
    insight = `Counting ESOPs flips the result: ${diffTotal > 0 ? nameB : nameA} is ahead by ${lakh(Math.abs(diffTotal))} in total value. ESOPs are not cash until you can sell them.`;
  else if (!tie && winner.offer.joining > 0 && winner.offer.clawback > 0)
    insight = `${winner.name} has a ${winner.offer.clawback}-year clawback on its ${formatINR(winner.offer.joining)} joining bonus. Leave earlier and you may have to repay it.`;

  const rows: [string, number, number, boolean?][] = [
    ["Annual CTC (stated)", offers.a.ctc, offers.b.ctc],
    ["Fixed cash pay", a.grossFixed, b.grossFixed],
    ["Expected variable pay", a.variable, b.variable],
    ["Joining bonus + buyout (year 1)", a.oneTime, b.oneTime],
    ["ESOP / RSU grant a year", offers.a.esop, offers.b.esop],
    ["Your PF", -a.employeePf, -b.employeePf],
    ["Professional Tax", -a.pt, -b.pt],
    ["Year 1 income tax", -a.taxY1, -b.taxY1],
    ["Monthly in-hand (fixed pay only)", a.monthlyInHand, b.monthlyInHand, true],
    ["Year 1 net cash", a.netY1, b.netY1],
    ["Net cash in year 2 and in year 3", a.netLater, b.netLater],
    ["3-year net cash", a.net3, b.net3, true],
    ["3-year total with ESOPs", a.total3, b.total3, true],
  ];

  const reference = REFERENCE_PAY.map((pay) => {
    const r = evaluateOffer({ ...SAMPLE.a, fixed: pay, varPct: 0, joining: 0, buyout: 0, esop: 0, pfMode: "cap", city: "mhka", pfInFixed: false }, "new", 0);
    return { pay, ...r };
  });

  const max = Math.max(1, ...[a, b].map((r) => SEGMENTS.reduce((s, x) => s + r.chart[x.key], 0)));

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/" }, { label: "Offer Letter Comparator" }]} />
      <h1 className="text-3xl mb-2">Offer Letter Comparator &amp; Real Take-Home Decoder</h1>
      <p className="text-charcoal/60 mb-8 max-w-2xl">
        Compare two job offers side by side: monthly in-hand pay and 3-year cash
        after income tax, PF and Professional Tax for FY 2026-27.
      </p>

      <div className="card-flat px-5 py-4 mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div role="group" aria-label="Tax regime" className="flex gap-2">
            {(["new", "old"] as Regime[]).map((r) => (
              <button key={r} type="button" aria-pressed={regime === r} onClick={() => setRegime(r)} className={`rounded-md border px-3 py-2 text-sm font-medium ${regime === r ? "border-accent bg-accentTint text-accent" : "border-slate-300 bg-white text-charcoal/70"}`}>
                {r === "new" ? "New regime" : "Old regime"}
              </button>
            ))}
          </div>
          {regime === "old" && (
            <NumberField label="Total deductions: 80C, 80D, HRA (₹)" value={deductions} onChange={setDeductions} />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonCls} onClick={share}>Copy shareable link</button>
          <button type="button" className={buttonCls} onClick={() => downloadPng({ a: { ...offers.a, name: nameA }, b: { ...offers.b, name: nameB } }, results, regime)}>Download summary PNG</button>
          <button type="button" className={buttonCls} onClick={reset}>Reset sample</button>
        </div>
        <p role="status" className="w-full text-xs text-charcoal/60 empty:hidden">{notice}</p>
      </div>

      <div className="hero-box mb-6 flex flex-wrap justify-between gap-4" aria-live="polite">
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">More cash over 3 years</p>
          <p className="font-display text-3xl text-ink break-words">{tie ? "Nearly identical" : winner.name}</p>
          <p className="text-sm text-charcoal/60 mt-1">
            Monthly in-hand gap {formatINR(Math.abs(b.monthlyInHand - a.monthlyInHand))}, year 1 cash gap {lakh(Math.abs(b.netY1 - a.netY1))}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">3-year cash difference</p>
          <p className="font-display text-3xl text-ledger">{lakh(Math.abs(diff3))}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <OfferForm id="a" offer={offers.a} set={set("a")} />
        <OfferForm id="b" offer={offers.b} set={set("b")} />
      </div>

      {insight && (
        <div className="mb-8">
          <InsightBanner message={insight} />
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {([
          ["Monthly in-hand", formatINR(a.monthlyInHand), formatINR(b.monthlyInHand)],
          ["Year 1 net cash", lakh(a.netY1), lakh(b.netY1)],
          ["3-year net cash", lakh(a.net3), lakh(b.net3)],
          ["3-year with ESOPs", lakh(a.total3), lakh(b.total3)],
        ] as const).map(([label, va, vb]) => (
          <div key={label} className="card px-5 py-4">
            <p className="text-xs uppercase tracking-wide text-charcoal/50 font-semibold mb-1">{label}</p>
            <div className="ledger-row"><span className="label">A</span><span className="fill" /><span className="value">{va}</span></div>
            <div className="ledger-row"><span className="label">B</span><span className="fill" /><span className="value">{vb}</span></div>
          </div>
        ))}
      </div>

      <div className="card px-6 py-5 mb-10">
        <h2 className="text-xl mb-4">Where year 1 pay goes</h2>
        {([[nameA, a], [nameB, b]] as [string, OfferResult][]).map(([name, r], i) => (
          <div key={i} className="mb-4">
            <p className="text-sm font-medium text-ink mb-1.5 break-words">{name}</p>
            <div className="flex h-7 overflow-hidden rounded-lg bg-paperDark">
              {SEGMENTS.map((s) => (
                <div key={s.key} className={s.cls} style={{ width: `${(r.chart[s.key] / max) * 100}%` }} title={`${s.label}: ${formatINR(r.chart[s.key])}`} />
              ))}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-4 text-xs text-charcoal/60">
          {SEGMENTS.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${s.cls}`} />{s.label}</span>
          ))}
        </div>
      </div>

      <h2 className="text-xl mb-4">Line-by-line breakdown</h2>
      <div className="card-flat overflow-x-auto mb-16">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">Component</th>
              <th className="px-4 py-2 text-right font-medium">{nameA}</th>
              <th className="px-4 py-2 text-right font-medium">{nameB}</th>
              <th className="px-4 py-2 text-right font-medium">B − A</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, va, vb, strong]) => {
              const d = Math.round(vb) - Math.round(va);
              return (
                <tr key={label} className={`border-t border-slate-100 ${strong ? "bg-accentTint/50 font-semibold" : ""}`}>
                  <td className="px-4 py-2 text-ink">{label}</td>
                  <td className="px-4 py-2 text-right font-mono">{formatINR(va || 0)}</td>
                  <td className="px-4 py-2 text-right font-mono">{formatINR(vb || 0)}</td>
                  <td className={`px-4 py-2 text-right font-mono ${d > 0 ? "text-ledger" : d < 0 ? "text-rust" : ""}`}>{d > 0 ? "+" : ""}{formatINR(d)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="text-xl mb-1">Monthly in-hand by fixed salary</h2>
      <p className="text-sm text-charcoal/60 mb-4">New regime, PF capped at ₹3,000 a month, Professional Tax ₹2,500 a year, employer PF paid on top of the salary shown.</p>
      <div className="card-flat overflow-x-auto mb-20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">Annual fixed pay</th>
              <th className="px-4 py-2 text-right font-medium">Income tax</th>
              <th className="px-4 py-2 text-right font-medium">PF + PT</th>
              <th className="px-4 py-2 text-right font-medium">Monthly in-hand</th>
            </tr>
          </thead>
          <tbody>
            {reference.map((r) => (
              <tr key={r.pay} className="border-t border-slate-100 font-mono">
                <td className="px-4 py-2">{formatINR(r.pay)}</td>
                <td className="px-4 py-2 text-right">{formatINR(r.taxFixed)}</td>
                <td className="px-4 py-2 text-right">{formatINR(r.employeePf + r.pt)}</td>
                <td className="px-4 py-2 text-right text-ink">{formatINR(r.monthlyInHand)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "take-home",
              label: "From CTC to take-home",
              content: (
                <>
                  <p>CTC is what an offer costs the employer, not what reaches your bank. Start from fixed pay and remove what is never paid to you each month.</p>
                  <FormulaBox>In-hand = fixed pay − employer PF and gratuity (if inside) − your PF − income tax − Professional Tax</FormulaBox>
                  <p>Basic is taken as 50% of fixed pay. Your PF is still your money, saved in your EPF account, but it is not spendable now.</p>
                </>
              ),
            },
            {
              id: "one-time",
              label: "Variable, bonus and ESOPs",
              content: (
                <p>Variable pay depends on performance, so enter the payout you really expect. A joining bonus is paid once, is taxable and may be clawed back. ESOPs and RSUs vest over years, are taxed when you get the shares and again when you sell at a gain, and private company shares may be hard to sell. They are shown apart from cash, at grant value.</p>
              ),
            },
            {
              id: "assumptions",
              label: "Assumptions",
              content: (
                <p>Pay is held level for 3 years. The same tax regime applies to both offers. Professional Tax assumes the top salary band. A joining bonus is assumed to be kept. Actual payslips differ with salary structure, HRA, meal cards and employer PF policy. These are estimates, not tax advice.</p>
              ),
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-2xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            { question: "How is in-hand salary calculated under the new tax regime for FY 2026-27?", answer: "Salaried people get a ₹75,000 standard deduction. Slabs are nil up to ₹4 lakh, then 5%, 10%, 15%, 20% and 25% for each further ₹4 lakh, and 30% above ₹24 lakh. Residents with taxable income up to ₹12 lakh pay no tax after the rebate, so salary up to ₹12.75 lakh is tax-free. A 4% cess applies." },
            { question: "What is the EPF wage ceiling now?", answer: "It rose from ₹15,000 to ₹25,000 a month on 17 September 2026 (S.O. 5109(E)). An employer who limits PF to the ceiling now deducts up to ₹3,000 a month, matched by the employer." },
            { question: "Should a joining bonus and ESOPs count as take-home?", answer: "Not as monthly take-home. A joining bonus is paid once and ESOPs are not cash until vested and sold. Compare monthly pay first, then the 3-year totals." },
            { question: "What is marginal relief just above ₹12 lakh?", answer: "Without it, earning a little over ₹12 lakh taxable would cost the full tax at once. It limits tax before cess to the amount above ₹12 lakh, up to about ₹12.71 lakh." },
          ]}
        />
      </div>

      <RelatedTools currentSlug="offer-letter-comparator" />
    </div>
  );
}
