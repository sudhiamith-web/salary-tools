"use client";

import { useMemo, useState } from "react";
import { computeTakeHome, DEFAULT_TAKE_HOME, type PfMode, type Regime, type TakeHomeInput } from "@/lib/calculators/takeHome";
import PayslipCard from "@/components/PayslipCard";
import ProjectionSection, { ProjectionPoint } from "@/components/ProjectionSection";
import SliderField from "@/components/SliderField";
import InsightBanner from "@/components/InsightBanner";
import { NumberField, Segmented } from "@/components/tool-kit";

const LEVELS = [600000, 900000, 1200000, 1500000, 1800000, 2400000, 3000000];
const BUMP = 100000;

export default function InHandCalculator({ initialCtc = 1200000, showProjection = true }: { initialCtc?: number; showProjection?: boolean }) {
  const [input, setInput] = useState<TakeHomeInput>({ ...DEFAULT_TAKE_HOME, ctc: initialCtc });
  const set = <K extends keyof TakeHomeInput>(key: K) => (value: TakeHomeInput[K]) => setInput((prev) => ({ ...prev, [key]: value }));

  const result = useMemo(() => computeTakeHome(input), [input]);
  const delta = useMemo(
    () => computeTakeHome({ ...input, ctc: input.ctc + BUMP }).monthlyInHand - result.monthlyInHand,
    [input, result]
  );
  const projection: ProjectionPoint[] = useMemo(
    () => LEVELS.map((ctc) => ({ label: `₹${ctc / 100000}L`, value: computeTakeHome({ ...input, ctc }).monthlyInHand })),
    [input]
  );

  return (
    <>
      <div className="grid lg:grid-cols-[1fr_380px] gap-10 mb-12">
        <div className="space-y-6 max-w-md">
          <SliderField label="Annual CTC" value={input.ctc} onChange={set("ctc")} suffix="₹ / year" min={300000} max={15000000} step={50000} />
          <Segmented<Regime> label="Tax regime" value={input.regime} onChange={set("regime")} options={[["new", "New regime"], ["old", "Old regime"]]} />
          <NumberField label="Basic salary (% of CTC)" value={input.basicPercent} onChange={set("basicPercent")} step={1} />
          <div>
            <span className="text-sm font-medium text-ink block mb-1.5">PF contribution</span>
            <Segmented<PfMode> label="PF contribution" value={input.pfMode} onChange={set("pfMode")} options={[["full", "12% of full basic"], ["cap", "Capped at ₹25,000 wage"]]} />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={input.gratuityInCtc} onChange={(e) => set("gratuityInCtc")(e.target.checked)} />
            Gratuity (4.81% of basic) is part of my CTC
          </label>
          <NumberField label="Professional tax (annual)" value={input.professionalTax} onChange={set("professionalTax")} step={100} hint="Varies by state; Delhi, Haryana and UP levy none." />
          {input.regime === "old" && (
            <>
              <NumberField label="80C investments besides PF" value={input.other80C} onChange={set("other80C")} hint="PF counts automatically; 80C is capped at ₹1,50,000." />
              <NumberField label="Other deductions (HRA exemption, 80D, home loan interest)" value={input.otherDeductions} onChange={set("otherDeductions")} />
            </>
          )}
        </div>

        <PayslipCard result={result} />
      </div>

      {delta > 0 && (
        <div className="mb-10 max-w-2xl">
          <InsightBanner message={`A ₹${BUMP.toLocaleString("en-IN")} higher CTC would add roughly ₹${Math.round(delta).toLocaleString("en-IN")}/month to your take-home`} />
        </div>
      )}

      {showProjection && (
        <div className="max-w-2xl mb-20">
          <ProjectionSection title="How take-home changes as CTC grows" data={projection} columnLabel="Annual CTC" valueLabel="Monthly take-home" />
        </div>
      )}
    </>
  );
}
