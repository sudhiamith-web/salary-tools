// Step-by-step question card with a progress bar. Reusable by any guided tool.

export default function StepFlow({
  steps,
  current,
  onStep,
  onFinish,
  finishLabel,
  children,
}: {
  steps: string[];
  current: number;
  onStep: (index: number) => void;
  onFinish: () => void;
  finishLabel: string;
  children: React.ReactNode;
}) {
  const last = current === steps.length - 1;
  return (
    <div className="card px-6 py-5">
      <ol className="flex gap-2 mb-6">
        {steps.map((label, i) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              onClick={() => onStep(i)}
              aria-current={i === current ? "step" : undefined}
              className="w-full text-left"
            >
              <span className={`block h-1.5 rounded-full mb-2 ${i <= current ? "bg-accent" : "bg-slate-200"}`} />
              <span className={`hidden sm:block text-xs ${i === current ? "text-accent font-medium" : "text-charcoal/50"}`}>
                {label}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <p className="sm:hidden text-sm font-medium text-accent mb-4">
        Step {current + 1} of {steps.length}: {steps[current]}
      </p>

      <div className="space-y-6">{children}</div>

      <div className="flex justify-between gap-3 mt-8">
        <button
          type="button"
          onClick={() => onStep(current - 1)}
          disabled={current === 0}
          className="rounded-md border border-slate-300 px-5 py-2 text-sm text-charcoal/70 disabled:invisible"
        >
          Back
        </button>
        <button
          type="button"
          onClick={() => (last ? onFinish() : onStep(current + 1))}
          className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accentDark"
        >
          {last ? finishLabel : "Next"}
        </button>
      </div>
    </div>
  );
}
