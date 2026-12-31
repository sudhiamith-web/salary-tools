import { formatINR } from "@/lib/calculators/salary";
import type { TakeHomeResult } from "@/lib/calculators/takeHome";

export function PayslipLedger({ result }: { result: TakeHomeResult }) {
  return (
    <div className="card px-6 py-5">
      <p className="text-xs uppercase tracking-widest text-ledger font-semibold mb-2">Earnings (annual)</p>
      <Row label="Cost to company" value={result.ctc} />
      <Row label="Basic" value={result.basic} />
      <Row label="Employer PF (inside CTC)" value={result.employerPf} />
      {result.gratuity > 0 && <Row label="Gratuity (inside CTC)" value={result.gratuity} />}
      <Row label="Gross salary" value={result.gross} />

      <p className="text-xs uppercase tracking-widest text-rust font-semibold mt-5 mb-2">Deductions (annual)</p>
      <Row label="Employee PF" value={result.employeePf} />
      <Row label="Income tax (incl. cess)" value={result.tax.total} />
      {result.tax.surcharge > 0 && <Row label="of which surcharge" value={result.tax.surcharge} />}
      <Row label="Professional tax" value={result.professionalTax} />

      <div className="border-t border-slate-200 mt-4 pt-3">
        <div className="ledger-row">
          <span className="label font-semibold text-ink">Net annual in-hand</span>
          <span className="fill" />
          <span className="value text-ledger">{formatINR(result.annualInHand)}</span>
        </div>
      </div>
    </div>
  );
}

export default function PayslipCard({ result }: { result: TakeHomeResult }) {
  return (
    <div className="sticky top-6 space-y-4">
      <div className="hero-box">
        <p className="text-xs uppercase tracking-widest text-accent font-semibold mb-1">Estimated monthly take-home</p>
        <h3 className="font-display text-3xl text-ink">{formatINR(result.monthlyInHand)}</h3>
      </div>
      <PayslipLedger result={result} />
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="ledger-row">
      <span className="label">{label}</span>
      <span className="fill" />
      <span className="value">{formatINR(value)}</span>
    </div>
  );
}
