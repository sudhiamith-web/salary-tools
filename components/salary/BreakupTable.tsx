// Plain server-rendered table, styled like ProjectionSection's.
export default function BreakupTable({ head, rows, caption }: { head: string[]; rows: React.ReactNode[][]; caption: string }) {
  return (
    <div className="card-flat overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-slate-50 text-left">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`px-4 py-2 font-medium text-charcoal/60 text-xs uppercase tracking-wide ${i ? "text-right" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t border-slate-100">
              {row.map((cell, i) => (
                <td key={i} className={`px-4 py-2 ${i ? "text-right font-mono text-ink whitespace-nowrap" : "text-charcoal/70"}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
