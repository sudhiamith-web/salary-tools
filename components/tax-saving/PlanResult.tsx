import Link from "next/link";
import Badge from "@/components/Badge";
import InsightBanner from "@/components/InsightBanner";
import { formatINR } from "@/lib/calculators/salary";
import type { Action, ActionKind, Plan } from "@/lib/calculators/taxSaving";

const KIND: Record<ActionKind, { label: string; variant: "success" | "outline" | "warn" }> = {
  salary: { label: "Salary change", variant: "success" },
  invest: { label: "Invest: your money, locked in", variant: "outline" },
  spend: { label: "Needs real spending", variant: "warn" },
  family: { label: "Family arrangement", variant: "warn" },
  portfolio: { label: "Investment sale", variant: "outline" },
  reinvest: { label: "Reinvestment, locked in", variant: "warn" },
  business: { label: "Business accounting", variant: "outline" },
};

const regimeName = (r: "new" | "old") => (r === "new" ? "New regime" : "Old regime");

export default function PlanResult({
  plan,
  currentRegime,
  hasBusiness,
  hasGains,
  harvestable,
  onToggle,
}: {
  plan: Plan;
  currentRegime: "new" | "old";
  hasBusiness: boolean;
  hasGains: boolean;
  harvestable: number; // long-term equity gain that could be booked tax-free
  onToggle: (id: string, on: boolean) => void;
}) {
  const invest = plan.steps.filter((s) => s.action.kind === "invest" || s.action.kind === "reinvest").reduce((t, s) => t + s.amount, 0);
  const spend = plan.steps.filter((s) => s.action.kind === "spend").reduce((t, s) => t + s.amount, 0);
  const switching = plan.regime !== currentRegime;
  const top = plan.extras[0];

  return (
    <div className="space-y-8" aria-live="polite">
      <div className="hero-box">
        <p className="text-xs uppercase tracking-widest text-charcoal/50 font-medium mb-1">
          {plan.totalSaving > 0 ? "You could save, for a full year" : "Your result"}
        </p>
        <p className="font-display text-4xl text-ink mb-1">
          {plan.totalSaving > 0 ? formatINR(plan.totalSaving) : "No further saving found"}
        </p>
        <p className="text-sm text-charcoal/70">
          Recommended: <strong>{regimeName(plan.regime)}</strong>. An estimate based on what you entered.
        </p>
      </div>

      <div className="card px-6 py-5">
        <Row label={`Tax today (${regimeName(currentRegime).toLowerCase()})`} value={formatINR(plan.taxNow)} />
        {switching && (
          <Row
            label={`Switch to ${regimeName(plan.regime).toLowerCase()}`}
            value={`${plan.regimeSaving >= 0 ? "saves " : "adds "}${formatINR(Math.abs(plan.regimeSaving))}`}
          />
        )}
        {plan.steps.length > 0 && (
          <Row label="Steps below" value={`saves ${formatINR(plan.steps.reduce((t, s) => t + s.saving, 0))}`} />
        )}
        <Row label="Tax after" value={formatINR(plan.taxAfter)} />
        {switching && plan.regimeSaving < 0 && (
          <p className="text-xs text-charcoal/60 mt-2">
            Switching pays off only together with the steps below. Don&apos;t switch without doing them.
          </p>
        )}
        {(invest > 0 || spend > 0) && (
          <p className="text-xs text-charcoal/60 mt-2">
            To get this you would
            {invest > 0 && ` lock in ${formatINR(invest)} of investments`}
            {invest > 0 && spend > 0 && " and"}
            {spend > 0 && ` spend ${formatINR(spend)}`}
            . Untick anything you won&apos;t do.
          </p>
        )}
      </div>

      {plan.steps.length > 0 && (
        <section>
          <h2 className="text-2xl mb-4">Your action plan</h2>
          <div className="space-y-3">
            {plan.steps.map((s) => (
              <ActionCard key={s.action.id} action={s.action} amount={s.amount} checked
                right={formatINR(s.saving)} onToggle={onToggle} />
            ))}
          </div>
        </section>
      )}

      {top && (
        <InsightBanner message={`${top.action.title}: ticking it would save ${formatINR(top.saving)} more`} />
      )}

      {plan.extras.length > 0 && (
        <section>
          <h2 className="text-2xl mb-4">Also consider</h2>
          <div className="space-y-3">
            {plan.extras.map((e) => (
              <ActionCard key={e.action.id} action={e.action} amount={plan.regime === "old" ? (e.action.amountOld ?? e.action.amount) : e.action.amount} checked={false}
                right={`+${formatINR(e.saving)}`} onToggle={onToggle} />
            ))}
          </div>
        </section>
      )}

      {hasBusiness && (switching || plan.regime === "old") && (
        <div className="callout-warn">
          <strong>Check before choosing a regime:</strong> with business or professional income, the
          old regime needs a separate form by the return due date, and you can switch back only once.
        </div>
      )}

      {harvestable > 0 && (
        <div className="callout-info text-sm">
          <strong>For later years:</strong> you can book {formatINR(harvestable)} of long-term equity
          gain tax-free before 31 March 2027 and buy back. That raises your cost, saving up to{" "}
          {formatINR(harvestable * 0.13)} of tax in a future year. It is not in the total above.
        </div>
      )}

      {(hasBusiness || hasGains) && (
        <div className="callout-info text-sm">
          <strong>Advance tax:</strong> gains and business income can attract interest if tax is not
          paid during the year. The next date is 15 March 2027.{" "}
          <Link href="/tools/advance-tax-calculator" className="text-accent underline">
            Check your instalments
          </Link>
          .
        </div>
      )}

      {plan.noEffect.length > 0 && (
        <div className="callout-warn">
          <strong>Would not lower your tax right now:</strong>{" "}
          {plan.noEffect.map((a) => a.title).join("; ")}.
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="ledger-row">
      <span className="label">{label}</span>
      <span className="fill" />
      <span className="value">{value}</span>
    </div>
  );
}

function ActionCard({
  action,
  amount,
  checked,
  right,
  onToggle,
}: {
  action: Action;
  amount: number;
  checked: boolean;
  right: string;
  onToggle: (id: string, on: boolean) => void;
}) {
  return (
    <div className="card-flat px-5 py-4">
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(action.id, e.target.checked)}
          className="mt-1 h-4 w-4 accent-accent"
        />
        <span className="flex-1">
          <span className="block font-medium text-ink">{action.title}</span>
          <span className="block text-xs text-charcoal/60 mb-2">
            {action.id.startsWith("gift") ? "Yearly interest moved" : "Amount"}: {formatINR(amount)}
            {["salary", "invest", "spend"].includes(action.kind) && " a year"}
          </span>
          <Badge variant={KIND[action.kind].variant}>{KIND[action.kind].label}</Badge>
        </span>
        <span className="font-mono font-medium text-ledger whitespace-nowrap">{right}</span>
      </label>
      <details className="mt-3 pl-7 text-sm text-charcoal/70">
        <summary className="cursor-pointer text-accent font-medium">How to do it</summary>
        <dl className="mt-2 space-y-2">
          <Detail term="What to do" text={action.how} />
          <Detail term="When" text={action.when} />
          <Detail term="Keep" text={action.proof} />
          <Detail term="Catch" text={action.catch} />
        </dl>
      </details>
    </div>
  );
}

function Detail({ term, text }: { term: string; text: string }) {
  return (
    <div>
      <dt className="font-medium text-ink">{term}</dt>
      <dd>{text}</dd>
    </div>
  );
}
