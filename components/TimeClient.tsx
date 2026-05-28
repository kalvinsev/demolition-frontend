"use client";

import { useState, useCallback } from "react";
import PageShell from "@/components/PageShell";
import type { TimeEntry, EmployeeWithStatus, PayrollReport, EmployeePayrollSummary } from "@/types";
import { exportEmployeePdf, exportFullReportPdf } from "@/utils/payrollPdf";

interface Props {
  entries: TimeEntry[];
  employees: EmployeeWithStatus[];
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}
function fmtMoney(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
function fmtPeriodDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_STYLE: Record<string, string> = {
  clocked_in:  "bg-green-500/15 text-green-400",
  on_break:    "bg-yellow-500/15 text-yellow-400",
  clocked_out: "bg-zinc-700 text-zinc-400",
};

function getPeriodDates(offset: number): { start: string; end: string } {
  const now = new Date();
  const endDate = new Date(now);
  endDate.setDate(now.getDate() - offset * 14);
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - 14);
  return {
    start: startDate.toISOString().split("T")[0],
    end: endDate.toISOString().split("T")[0],
  };
}

function EmployeePayrollCard({ emp, report }: { emp: EmployeePayrollSummary; report: PayrollReport }) {
  const [expanded, setExpanded] = useState(false);
  const hasOT = emp.overtime_hours > 0;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div
        className="w-full grid grid-cols-[1fr_80px_80px_100px_110px_32px_24px] gap-3 items-center px-5 py-4 cursor-pointer hover:bg-zinc-800/40 transition-colors"
        onClick={() => setExpanded((v) => !v)}
      >
        <div>
          <p className="text-white font-semibold text-sm">{emp.employee_name}</p>
          <p className="text-zinc-500 text-xs capitalize">{emp.role}</p>
        </div>
        <div className="text-right">
          <p className="text-zinc-200 text-sm font-mono font-semibold">{emp.total_hours.toFixed(2)}h</p>
          <p className="text-zinc-500 text-xs">total</p>
        </div>
        <div className="text-right">
          {hasOT ? (
            <>
              <p className="text-orange-400 text-sm font-mono font-semibold">{emp.overtime_hours.toFixed(2)}h</p>
              <p className="text-zinc-500 text-xs">OT</p>
            </>
          ) : (
            <>
              <p className="text-zinc-500 text-sm">—</p>
              <p className="text-zinc-600 text-xs">OT</p>
            </>
          )}
        </div>
        <div className="text-right">
          <p className="text-zinc-400 text-xs">{fmtMoney(emp.regular_pay)}</p>
          {hasOT && <p className="text-orange-400 text-xs">+{fmtMoney(emp.overtime_pay)} OT</p>}
        </div>
        <div className="text-right">
          <p className="text-green-400 font-bold text-sm">{fmtMoney(emp.gross_pay)}</p>
          <p className="text-zinc-500 text-xs">gross pay</p>
        </div>
        {/* Per-employee PDF export */}
        <button
          onClick={(e) => { e.stopPropagation(); exportEmployeePdf(emp, report); }}
          title="Export PDF"
          className="flex items-center justify-center w-7 h-7 rounded-md bg-zinc-700 hover:bg-blue-600 text-zinc-400 hover:text-white transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3M3 7V4a1 1 0 011-1h16a1 1 0 011 1v3" />
          </svg>
        </button>
        <span className="text-zinc-500 text-xs text-right">{expanded ? "▲" : "▼"}</span>
      </div>

      {expanded && (
        <div className="border-t border-zinc-800 px-5 py-4 bg-zinc-950/40">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-3">Daily Breakdown</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {emp.days.map((d) => (
              <div key={d.date} className="bg-zinc-800 rounded-lg px-3 py-2 flex justify-between items-center">
                <span className="text-zinc-400 text-xs">
                  {new Date(d.date + "T00:00:00").toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}
                </span>
                <span className="text-white text-xs font-mono font-semibold">{d.hours.toFixed(2)}h</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <div className="bg-zinc-800/60 rounded-lg px-3 py-2">
              <p className="text-zinc-500 mb-0.5">Regular ({emp.regular_hours.toFixed(2)}h × ${emp.pay_rate}/hr)</p>
              <p className="text-zinc-200 font-semibold">{fmtMoney(emp.regular_pay)}</p>
            </div>
            {hasOT && (
              <div className="bg-zinc-800/60 rounded-lg px-3 py-2">
                <p className="text-zinc-500 mb-0.5">Overtime ({emp.overtime_hours.toFixed(2)}h × ${(emp.pay_rate * 1.5).toFixed(2)}/hr)</p>
                <p className="text-orange-400 font-semibold">{fmtMoney(emp.overtime_pay)}</p>
              </div>
            )}
            <div className="bg-zinc-800/60 rounded-lg px-3 py-2">
              <p className="text-zinc-500 mb-0.5">Gross Pay</p>
              <p className="text-green-400 font-bold">{fmtMoney(emp.gross_pay)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PayrollReportTab() {
  const [periodOffset, setPeriodOffset] = useState(0);
  const [customMode, setCustomMode] = useState(false);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [report, setReport] = useState<PayrollReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchReport = useCallback(async (start: string, end: string) => {
    setLoading(true);
    setError("");
    setReport(null);
    try {
      const res = await fetch(`/api/payroll-report?period_start=${start}&period_end=${end}`);
      if (!res.ok) { setError("Failed to load report"); return; }
      setReport(await res.json());
    } catch {
      setError("Network error — try again");
    } finally {
      setLoading(false);
    }
  }, []);

  function handlePreset(offset: number) {
    setPeriodOffset(offset);
    setCustomMode(false);
    const { start, end } = getPeriodDates(offset);
    fetchReport(start, end);
  }

  function handleCustom() {
    if (!customStart || !customEnd) return;
    fetchReport(customStart, customEnd);
  }

  return (
    <div>
      {/* Period selector */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-3">Pay Period</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {[
            { label: "Current Period", offset: 0 },
            { label: "Previous Period", offset: 1 },
            { label: "2 Periods Ago", offset: 2 },
          ].map(({ label, offset }) => (
            <button
              key={offset}
              onClick={() => handlePreset(offset)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                !customMode && periodOffset === offset
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setCustomMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              customMode ? "bg-blue-600 text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            Custom Range
          </button>
        </div>
        {customMode && (
          <div className="flex flex-wrap gap-3 items-end mt-2">
            <div>
              <p className="text-xs text-zinc-500 mb-1">Start Date</p>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 text-white rounded-lg px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <p className="text-xs text-zinc-500 mb-1">End Date</p>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 text-white rounded-lg px-3 py-1.5 text-sm"
              />
            </div>
            <button
              onClick={handleCustom}
              disabled={!customStart || !customEnd}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg text-sm font-medium transition-colors"
            >
              Generate
            </button>
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-3" />
          <span className="text-zinc-400 text-sm">Generating report…</span>
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {!report && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-zinc-400 text-sm">Select a pay period above to generate the report.</p>
        </div>
      )}

      {report && (
        <div>
          {/* Report header */}
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-white font-bold text-lg">Payroll Report</h2>
              <p className="text-zinc-400 text-sm">
                {fmtPeriodDate(report.period_start)} — {fmtPeriodDate(report.period_end)}
              </p>
              <p className="text-zinc-500 text-xs mt-0.5">Base rate: ${report.pay_rate}/hr · OT: ${(report.pay_rate * 1.5).toFixed(2)}/hr (over 40h/week)</p>
            </div>
            <button
              onClick={() => exportFullReportPdf(report)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17v3a1 1 0 001 1h16a1 1 0 001-1v-3M3 7V4a1 1 0 011-1h16a1 1 0 011 1v3" />
              </svg>
              Export PDF
            </button>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Employees",    value: report.employees.length,              color: "text-blue-400" },
              { label: "Total Hours",  value: `${report.total_hours.toFixed(2)}h`,  color: "text-zinc-200" },
              { label: "Total Payroll",value: fmtMoney(report.total_payroll),       color: "text-green-400" },
              {
                label: "OT Hours",
                value: `${report.employees.reduce((s, e) => s + e.overtime_hours, 0).toFixed(2)}h`,
                color: "text-orange-400",
              },
            ].map((s) => (
              <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-400 mb-1">{s.label}</p>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[1fr_80px_80px_100px_110px_32px_24px] gap-3 px-5 py-2 mb-1">
            {["Employee", "Total Hrs", "OT Hrs", "Breakdown", "Gross Pay", "", ""].map((h) => (
              <p key={h} className="text-xs font-semibold text-zinc-500 uppercase tracking-wide text-right first:text-left">{h}</p>
            ))}
          </div>

          {/* Employee rows */}
          <div className="flex flex-col gap-2">
            {report.employees.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-zinc-900 border border-zinc-800 rounded-xl">
                <p className="text-zinc-400 text-sm">No time entries found for this period.</p>
              </div>
            ) : (
              report.employees.map((emp) => <EmployeePayrollCard key={emp.employee_id} emp={emp} report={report} />)
            )}
          </div>

          {/* Totals row */}
          {report.employees.length > 0 && (
            <div className="mt-4 grid grid-cols-[1fr_80px_80px_100px_110px_32px_24px] gap-3 items-center px-5 py-4 bg-zinc-800 rounded-xl border border-zinc-700">
              <p className="text-zinc-300 font-bold text-sm">Total ({report.employees.length} employees)</p>
              <p className="text-zinc-200 font-bold text-sm font-mono text-right">{report.total_hours.toFixed(2)}h</p>
              <p className="text-orange-400 font-bold text-sm font-mono text-right">
                {report.employees.reduce((s, e) => s + e.overtime_hours, 0).toFixed(2)}h
              </p>
              <div />
              <p className="text-green-400 font-bold text-sm text-right">{fmtMoney(report.total_payroll)}</p>
              <div />
              <div />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TimeClient({ entries, employees }: Props) {
  const [tab, setTab] = useState<"logs" | "payroll">("logs");
  const empMap = Object.fromEntries(employees.map((e) => [e.id, `${e.first_name} ${e.last_name}`]));

  const now = new Date();
  const todayStr = now.toDateString();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());

  const todayEntries = entries.filter((e) => new Date(e.clock_in).toDateString() === todayStr);
  const weekEntries  = entries.filter((e) => new Date(e.clock_in) >= weekStart);
  const clockedIn    = employees.filter((e) => e.clock_status !== "clocked_out");
  const weekHours    = weekEntries.reduce((s, e) => s + (e.total_hours ?? 0), 0);

  return (
    <PageShell title="Time Tracking" subtitle="Clock logs and payroll reports">
      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-zinc-900 border border-zinc-800 rounded-xl p-1 w-fit">
        {(["logs", "payroll"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t ? "bg-zinc-700 text-white" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {t === "logs" ? "Live / Logs" : "Payroll Report"}
          </button>
        ))}
      </div>

      {tab === "logs" && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { label: "Clocked In Now",  value: clockedIn.length,          color: "text-green-400" },
              { label: "Hours This Week", value: `${weekHours.toFixed(1)}h`, color: "text-blue-400" },
              { label: "Entries Today",   value: todayEntries.length,        color: "text-orange-400" },
              { label: "On Break Now",    value: employees.filter((e) => e.clock_status === "on_break").length, color: "text-yellow-400" },
            ].map((s) => (
              <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-400 mb-1">{s.label}</p>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Live status */}
          {clockedIn.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 mb-6">
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-3">Live Status</p>
              <div className="flex flex-wrap gap-2">
                {clockedIn.map((emp) => (
                  <div key={emp.id} className="flex items-center gap-2 bg-zinc-800 rounded-xl px-3 py-2">
                    <div className={`w-2 h-2 rounded-full ${emp.clock_status === "on_break" ? "bg-yellow-500" : "bg-green-500 animate-pulse"}`} />
                    <span className="text-white text-sm font-medium">{emp.first_name} {emp.last_name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_STYLE[emp.clock_status]}`}>
                      {emp.clock_status === "on_break" ? "Break" : "In"}
                    </span>
                    {emp.clock_in && <span className="text-zinc-500 text-xs">since {fmtTime(emp.clock_in)}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Entries table */}
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-zinc-300 font-semibold mb-1">No time entries yet</p>
              <p className="text-zinc-500 text-sm">Entries appear when employees clock in</p>
            </div>
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
              <div className="min-w-[640px]">
              <div className="grid grid-cols-[1fr_120px_140px_70px_70px_80px] gap-4 px-4 py-2.5 border-b border-zinc-800">
                {["Employee", "Date", "In → Out", "Break", "Hours", "Location"].map((h) => (
                  <p key={h} className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{h}</p>
                ))}
              </div>
              {entries.map((e, i) => (
                <div key={e.id} className={`grid grid-cols-[1fr_120px_140px_70px_70px_80px] gap-4 items-center px-4 py-3 ${i > 0 ? "border-t border-zinc-800/60" : ""}`}>
                  <p className="text-white text-sm font-medium truncate">{empMap[e.employee_id] ?? "—"}</p>
                  <p className="text-zinc-400 text-sm whitespace-nowrap">{fmtDate(e.clock_in)}</p>
                  <p className="text-zinc-300 text-sm whitespace-nowrap font-mono">
                    {fmtTime(e.clock_in)} → {e.clock_out ? fmtTime(e.clock_out) : <span className="text-green-400">active</span>}
                  </p>
                  <p className="text-zinc-400 text-sm text-right">
                    {e.break_minutes != null ? `${e.break_minutes}m` : "—"}
                  </p>
                  <p className="text-zinc-200 text-sm font-semibold text-right">
                    {e.total_hours != null ? `${e.total_hours}h` : "—"}
                  </p>
                  <div className="flex flex-col gap-0.5 items-end">
                    {e.clock_in_latitude ? (
                      <a
                        href={`https://maps.google.com/?q=${e.clock_in_latitude},${e.clock_in_longitude}`}
                        target="_blank" rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
                      >
                        In ↗
                      </a>
                    ) : <span className="text-xs text-zinc-600">In —</span>}
                    {e.clock_out_latitude ? (
                      <a
                        href={`https://maps.google.com/?q=${e.clock_out_latitude},${e.clock_out_longitude}`}
                        target="_blank" rel="noopener noreferrer"
                        className="text-xs text-zinc-400 hover:text-zinc-200 whitespace-nowrap"
                      >
                        Out ↗
                      </a>
                    ) : e.clock_out ? <span className="text-xs text-zinc-600">Out —</span> : null}
                  </div>
                </div>
              ))}
              </div>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "payroll" && <PayrollReportTab />}
    </PageShell>
  );
}
