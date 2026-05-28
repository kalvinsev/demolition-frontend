import PageShell from "@/components/PageShell";
import StatCard from "@/components/StatCard";

const JOB_STATUSES = [
  { label: "Scheduled", color: "blue", count: 0 },
  { label: "Active",    color: "orange", count: 0 },
  { label: "Overdue",   color: "red", count: 0 },
  { label: "Completed", color: "green", count: 0 },
] as const;

const PIPELINE = [
  { key: "scheduled",        label: "Scheduled",        color: "bg-blue-500" },
  { key: "dropped",          label: "Dropped",           color: "bg-yellow-500" },
  { key: "active",           label: "Active",            color: "bg-orange-500" },
  { key: "pickup_requested", label: "Pickup Requested",  color: "bg-purple-500" },
  { key: "completed",        label: "Completed",         color: "bg-green-500" },
];

export default function JobsPage() {
  return (
    <PageShell
      title="Jobs"
      subtitle="Container drop & pickup lifecycle"
      action={
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Job
        </button>
      }
    >
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {JOB_STATUSES.map((s) => (
          <StatCard key={s.label} label={s.label} value={s.count} color={s.color} />
        ))}
      </div>

      {/* Pipeline legend */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
        <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wide mb-3">Job Pipeline</p>
        <div className="flex flex-wrap items-center gap-2">
          {PIPELINE.map((step, i) => (
            <div key={step.key} className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${step.color}`} />
              <span className="text-sm text-zinc-300">{step.label}</span>
              {i < PIPELINE.length - 1 && (
                <svg className="w-3 h-3 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Empty state */}
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center mb-4">
          <svg className="w-7 h-7 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0" />
          </svg>
        </div>
        <p className="text-zinc-300 font-semibold mb-1">No jobs yet</p>
        <p className="text-zinc-500 text-sm mb-4">Create your first job to get started</p>
        <button className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
          Create Job
        </button>
      </div>
    </PageShell>
  );
}
