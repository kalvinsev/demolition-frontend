import PageShell from "@/components/PageShell";
import StatCard from "@/components/StatCard";

const STATUSES = [
  { label: "Draft",   color: "bg-zinc-700 text-zinc-300" },
  { label: "Sent",    color: "bg-blue-500/15 text-blue-400" },
  { label: "Paid",    color: "bg-green-500/15 text-green-400" },
  { label: "Overdue", color: "bg-red-500/15 text-red-400" },
];

export default function InvoicesPage() {
  return (
    <PageShell
      title="Invoices"
      subtitle="Billing, payments & revenue tracking"
      action={
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Invoice
        </button>
      }
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total Revenue" value="$0"  color="green" />
        <StatCard label="Outstanding"   value="$0"  color="orange" />
        <StatCard label="Overdue"       value="$0"  color="red" />
        <StatCard label="This Month"    value="$0"  color="blue" />
      </div>

      {/* Status legend */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
        <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wide mb-3">Invoice Statuses</p>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <span key={s.label} className={`text-xs font-medium px-3 py-1 rounded-full ${s.color}`}>
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center mb-4">
          <svg className="w-7 h-7 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>
        <p className="text-zinc-300 font-semibold mb-1">No invoices yet</p>
        <p className="text-zinc-500 text-sm mb-4">Invoices are generated when jobs are completed</p>
        <button className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
          Create Invoice
        </button>
      </div>
    </PageShell>
  );
}
