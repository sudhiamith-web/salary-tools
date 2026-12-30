"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { simulate, type EmpType, type PfMode, type Side, type SimInput } from "@/lib/calculators/labourSim";
import { CITIES, type City } from "@/lib/calculators/offerCompare";
import { formatINR } from "@/lib/calculators/salary";
import ArticleWithTOC from "@/components/ArticleWithTOC";
import Breadcrumb from "@/components/Breadcrumb";
import FAQAccordion from "@/components/FAQAccordion";
import InsightBanner from "@/components/InsightBanner";
import RelatedTools from "@/components/RelatedTools";
import SliderField from "@/components/SliderField";
import { FormulaBox } from "@/components/ToolArticle";

const SAMPLE: SimInput = { gross: 150000, basicPct: 35, pfMode: "full", empType: "perm", tenure: 5, city: "mhka", inCtc: true };

// Adding 0 turns -0 into 0, so no "-₹0" appears.
const money = (n: number) => formatINR(Math.round(n) + 0);
const signed = (n: number) => `${Math.round(n) > 0 ? "+" : ""}${money(n)}`;
const tone = (n: number) => (Math.round(n) > 0 ? "text-ledger" : Math.round(n) < 0 ? "text-rust" : "text-ink");

/** Reads a shared link. Anything malformed keeps the sample value. */
function fromQuery(search: string): SimInput {
  const q = new URLSearchParams(search);
  const num = (k: string, fallback: number) => {
    const v = q.get(k);
    return v !== null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : fallback;
  };
  const city = q.get("city");
  return {
    gross: num("gross", SAMPLE.gross),
    basicPct: Math.min(100, num("basicPct", SAMPLE.basicPct)),
    tenure: Math.max(1, num("tenure", SAMPLE.tenure)),
    pfMode: q.get("pfMode") === "cap" ? "cap" : "full",
    empType: q.get("empType") === "fte" ? "fte" : "perm",
    city: city && Object.prototype.hasOwnProperty.call(CITIES, city) ? (city as City) : SAMPLE.city,
    inCtc: q.get("inCtc") !== "0",
  };
}

const selectCls = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";
const buttonCls = "rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent";

const SEGMENTS = [
  { label: "In-hand", cls: "bg-accentDark", value: (s: Side) => s.inHand },
  { label: "Your PF + employer PF", cls: "bg-accent", value: (s: Side) => s.employeePf + s.employerPf },
  { label: "Gratuity accrual", cls: "bg-accentLight", value: (s: Side) => s.gratuity },
  { label: "Income tax + PT", cls: "bg-rust", value: (s: Side) => s.tax + s.pt },
];

function Line({ label, value, cls = "" }: { label: string; value: string; cls?: string }) {
  return (
    <div className="ledger-row">
      <span className="label">{label}</span>
      <span className="fill" />
      <span className={`value ${cls}`}>{value}</span>
    </div>
  );
}

function downloadPng(input: SimInput, r: ReturnType<typeof simulate>) {
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  canvas.height = 440;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = (value: string, x: number, y: number, color: string, font: string, width = 260) => {
    ctx.fillStyle = color;
    ctx.font = `${font} sans-serif`;
    ctx.fillText(value, x, y, width);
  };
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 920, 440);
  text("SALARY-TOOLS.COM  •  LABOUR CODES: 50% WAGE RULE", 44, 52, "#A78BFA", "bold 15px", 840);
  text(`Basic + DA ${input.basicPct}% → 50% wage rule`, 44, 92, "#ffffff", "bold 28px", 840);
  text("CURRENT", 370, 145, "#A78BFA", "bold 15px");
  text("50% RULE", 650, 145, "#A78BFA", "bold 15px", 230);
  const rows: [string, number, number][] = [
    ["Wages a month", r.now.wages, r.next.wages],
    ["Your + employer PF a month", r.now.employeePf * 2, r.next.employeePf * 2],
    ["Gratuity accrual a year", r.now.gratuity * 12, r.next.gratuity * 12],
    ["Monthly in-hand", r.now.inHand, r.next.inHand],
  ];
  rows.forEach(([label, a, b], i) => {
    const y = 188 + i * 42;
    text(label, 44, y, "#CBD5E1", "17px", 300);
    text(money(a), 370, y, "#ffffff", "17px");
    text(money(b), 650, y, "#ffffff", "17px", 230);
  });
  text(`Net gain over ${r.tenure} years: ${signed(r.netGain)}`, 44, 375, "#ffffff", "bold 20px", 840);
  text("New tax regime, FY 2026-27  •  PF interest not included  •  Estimates only", 44, 412, "#9CA3AF", "13px", 840);
  const link = document.createElement("a");
  link.download = "labour-codes-simulation-salary-tools.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export default function LabourSimulator() {
  const [input, setInput] = useState(SAMPLE);
  const [notice, setNotice] = useState("");
  const set = (patch: Partial<SimInput>) => setInput((i) => ({ ...i, ...patch }));

  useEffect(() => {
    if (window.location.search) setInput(fromQuery(window.location.search));
  }, []);

  const r = useMemo(() => simulate(input), [input]);
  const { now, next } = r;

  const share = async () => {
    const q = new URLSearchParams(Object.entries(input).map(([k, v]) => [k, typeof v === "boolean" ? (v ? "1" : "0") : String(v)]));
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
    setInput(SAMPLE);
    setNotice("");
    window.history.replaceState(null, "", window.location.pathname);
  };

  const compliant = r.addBack < 0.5;
  const headline = compliant
    ? "You already meet the 50% rule"
    : Math.abs(r.inHandChange) < 1
      ? "Take-home stays the same"
      : `Take-home ${r.inHandChange < 0 ? "falls" : "rises"} ${money(Math.abs(r.inHandChange))} a month`;

  let insight = "";
  if (!compliant && !r.eligible)
    insight = `Gratuity is not payable before 5 years. Stay 5 years and the extra gratuity at this pay would be ${money(r.gratuityChangeYear * 5)}.`;

  const rows: [string, number, number, boolean?][] = [
    ["Wages (Basic + DA + add-back)", now.wages, next.wages],
    ["Your PF", now.employeePf, next.employeePf],
    ["Employer PF", now.employerPf, next.employerPf],
    ["Gratuity accrual", now.gratuity, next.gratuity],
    ["Income tax (new regime)", now.tax, next.tax],
    ["Professional Tax", now.pt, next.pt],
    ["In-hand take-home", now.inHand, next.inHand, true],
  ];

  const reference = [60000, 100000, 150000, 250000].map((gross) => ({ gross, ...simulate({ ...SAMPLE, gross }) }));
  const max = Math.max(1, ...[now, next].map((s) => SEGMENTS.reduce((sum, x) => sum + x.value(s), 0)));

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Calculators", href: "/" }, { label: "Labour Codes Simulator" }]} />
      <h1 className="text-3xl mb-2">Indian Labour Codes Transition Simulator</h1>
      <p className="text-charcoal/60 mb-4 max-w-2xl">
        See how the 50% wage rule and the ₹25,000 EPF ceiling change your
        monthly in-hand salary, PF, gratuity and gain over your tenure.
      </p>
      <div className="callout-warn mb-8 max-w-2xl">
        This is a quick estimate that treats everything except Basic + DA as
        allowances. To test each pay component, use the{" "}
        <Link href="/tools/labour-code-salary-structure-checker" className="underline">Labour Code Salary Structure Checker</Link>.
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <button type="button" className={buttonCls} onClick={share}>Copy shareable link</button>
        <button type="button" className={buttonCls} onClick={() => downloadPng(input, r)}>Download summary PNG</button>
        <button type="button" className={buttonCls} onClick={reset}>Reset sample</button>
        <p role="status" className="w-full text-xs text-charcoal/60 empty:hidden">{notice}</p>
      </div>

      <div className="grid lg:grid-cols-[380px_minmax(0,1fr)] gap-8 mb-10 items-start">
        <div className="card px-5 py-5 space-y-5">
          <SliderField label="Monthly fixed gross / CTC" value={input.gross} onChange={(gross) => set({ gross })} suffix="₹" min={15000} max={1000000} step={5000} />
          <SliderField label="Current Basic + DA" value={input.basicPct} onChange={(basicPct) => set({ basicPct })} suffix="%" min={20} max={70} step={1} />
          <label className="block">
            <span className="text-sm font-medium text-ink block mb-1.5">EPF contribution</span>
            <select className={selectCls} value={input.pfMode} onChange={(e) => set({ pfMode: e.target.value as PfMode })}>
              <option value="full">12% of full wages</option>
              <option value="cap">12% up to ₹25,000 a month</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-ink block mb-1.5">Employment type</span>
            <select className={selectCls} value={input.empType} onChange={(e) => set({ empType: e.target.value as EmpType })}>
              <option value="perm">Permanent (gratuity after 5 years)</option>
              <option value="fte">Fixed-term (gratuity after 1 year)</option>
            </select>
          </label>
          <SliderField label="Expected tenure" value={input.tenure} onChange={(tenure) => set({ tenure })} suffix="years" min={1} max={15} step={1} />
          <label className="block">
            <span className="text-sm font-medium text-ink block mb-1.5">Work city (Professional Tax)</span>
            <select className={selectCls} value={input.city} onChange={(e) => set({ city: e.target.value as City })}>
              {Object.entries(CITIES).map(([key, c]) => (
                <option key={key} value={key}>{`${c.label} (₹${c.annualPt.toLocaleString("en-IN")} a year)`}</option>
              ))}
            </select>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 accent-accent" checked={input.inCtc} onChange={(e) => set({ inCtc: e.target.checked })} />
            Employer PF and gratuity are inside this CTC
          </label>
        </div>

        <div className="space-y-4 min-w-0">
          <div className="hero-box" aria-live="polite">
            <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Impact of the 50% rule</p>
            <p className="font-display text-3xl text-ink">{headline}</p>
            <p className="text-sm text-charcoal/60 mt-1">Allowance add-back: {money(r.addBack)} a month</p>
          </div>

          <div className="card px-6 py-5">
            <h2 className="text-lg mb-2">Over {r.tenure} {r.tenure === 1 ? "year" : "years"}</h2>
            <Line label="Extra PF (yours + employer)" value={signed(r.extraPf)} cls={tone(r.extraPf)} />
            <Line label={r.eligible ? "Extra gratuity" : "Extra gratuity (not yet payable)"} value={signed(r.extraGratuity)} cls={tone(r.extraGratuity)} />
            <Line label="Change in take-home" value={signed(r.takeHomeTotal)} cls={tone(r.takeHomeTotal)} />
            <div className="border-t border-slate-200 mt-3 pt-3">
              <Line label="Net gain" value={signed(r.netGain)} cls={tone(r.netGain)} />
            </div>
            <p className="text-xs text-charcoal/50 mt-2">PF interest is not included.</p>
          </div>

          {insight && <InsightBanner message={insight} />}

          <div className="card px-6 py-5">
            <h2 className="text-lg mb-3">Monthly split</h2>
            {([["Current structure", now], ["With the 50% rule", next]] as [string, Side][]).map(([label, s]) => (
              <div key={label} className="mb-4">
                <div className="flex justify-between gap-3 text-sm mb-1.5">
                  <span className="font-medium text-ink">{label}</span>
                  <span className="font-mono">{money(s.inHand)} in-hand</span>
                </div>
                <div className="flex h-7 overflow-hidden rounded-lg bg-paperDark">
                  {SEGMENTS.map((x) => (
                    <div key={x.label} className={x.cls} style={{ width: `${(x.value(s) / max) * 100}%` }} title={`${x.label}: ${money(x.value(s))}`} />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-4 text-xs text-charcoal/60">
              {SEGMENTS.map((x) => (
                <span key={x.label} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${x.cls}`} />{x.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card-flat overflow-x-auto mb-16">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">Monthly component</th>
              <th className="px-4 py-2 text-right font-medium">Current</th>
              <th className="px-4 py-2 text-right font-medium">50% rule</th>
              <th className="px-4 py-2 text-right font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b, strong]) => (
              <tr key={label} className={`border-t border-slate-100 ${strong ? "bg-accentTint/50 font-semibold" : ""}`}>
                <td className="px-4 py-2 text-ink">{label}</td>
                <td className="px-4 py-2 text-right font-mono">{money(a)}</td>
                <td className="px-4 py-2 text-right font-mono">{money(b)}</td>
                <td className="px-4 py-2 text-right font-mono">{signed(b - a)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-xl mb-1">Quick reference: Basic moving from 35% to 50%</h2>
      <p className="text-sm text-charcoal/60 mb-4">PF at 12% of full wages, inside CTC.</p>
      <div className="card-flat overflow-x-auto mb-20">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-charcoal/60">
              <th className="px-4 py-2 text-left font-medium">Monthly gross</th>
              <th className="px-4 py-2 text-right font-medium">Add-back</th>
              <th className="px-4 py-2 text-right font-medium">Extra PF of yours / month</th>
              <th className="px-4 py-2 text-right font-medium">Extra gratuity / year</th>
            </tr>
          </thead>
          <tbody>
            {reference.map((x) => (
              <tr key={x.gross} className="border-t border-slate-100 font-mono">
                <td className="px-4 py-2">{money(x.gross)}</td>
                <td className="px-4 py-2 text-right">{money(x.addBack)}</td>
                <td className="px-4 py-2 text-right">{signed(x.next.employeePf - x.now.employeePf)}</td>
                <td className="px-4 py-2 text-right">{signed(x.gratuityChangeYear)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-20">
        <ArticleWithTOC
          sections={[
            {
              id: "rule",
              label: "The 50% wage rule",
              content: (
                <>
                  <p>Under the Labour Codes, if excluded allowances are more than half of total pay, the excess counts as wages. PF and gratuity are then worked on the higher figure.</p>
                  <FormulaBox>Add-back = max(0, 50% of gross − (Basic + DA))</FormulaBox>
                </>
              ),
            },
            {
              id: "gain",
              label: "How the net gain is worked out",
              content: (
                <>
                  <p>More PF and gratuity is paid for partly out of your take-home, so both sides are counted.</p>
                  <FormulaBox>Net gain = extra PF + payable extra gratuity + change in take-home</FormulaBox>
                </>
              ),
            },
            {
              id: "assumptions",
              label: "Assumptions",
              content: (
                <p>Pay stays level for the whole tenure, PF interest is left out and the new tax regime applies. Professional Tax assumes the top salary band. Your employer may restructure pay differently. These are estimates, not advice.</p>
              ),
            },
          ]}
        />
      </div>

      <div className="mb-20">
        <h2 className="text-2xl mb-4">Frequently asked questions</h2>
        <FAQAccordion
          items={[
            { question: "What is the 50% wage rule?", answer: "Wages (basic pay, DA and retaining allowance) are tested against total pay. If excluded items exceed half of it, the excess is added back to wages for PF, gratuity and similar benefits." },
            { question: "Will my take-home fall?", answer: "It can. If PF is on full wages, both contributions rise. If PF is capped and you are already above ₹25,000 of wages, PF does not change, but a higher gratuity cost inside CTC can still reduce take-home slightly." },
            { question: "Do fixed-term employees get gratuity after 1 year?", answer: "Yes. Fixed-term employees qualify on a pro-rata basis after 1 year of continuous service, while permanent employees generally need 5 years." },
            { question: "How is gratuity calculated?", answer: "Last drawn monthly wages × 15 / 26 × years of service. A higher wage figure raises it." },
          ]}
        />
      </div>

      <RelatedTools currentSlug="labour-codes-simulator" />
    </div>
  );
}
