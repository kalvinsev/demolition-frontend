"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageShell from "@/components/PageShell";
import type { EmployeeWithStatus } from "@/types";

const ROLE_STYLE: Record<string, string> = {
  admin:      "bg-blue-500/15 text-blue-400",
  dispatcher: "bg-purple-500/15 text-purple-400",
  driver:     "bg-orange-500/15 text-orange-400",
};

const CLOCK_STYLE: Record<string, string> = {
  clocked_in:  "bg-green-500/15 text-green-400",
  on_break:    "bg-yellow-500/15 text-yellow-400",
  clocked_out: "bg-zinc-700 text-zinc-400",
};

const CLOCK_LABEL: Record<string, string> = {
  clocked_in:  "Clocked In",
  on_break:    "On Break",
  clocked_out: "Off",
};

interface Props {
  employees: EmployeeWithStatus[];
}

const EMPTY_FORM = { first_name: "", last_name: "", email: "", phone: "", role: "driver" as const, password: "" };

export default function EmployeesClient({ employees }: Props) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const drivers = employees.filter((e) => e.role === "driver").length;
  const admins  = employees.filter((e) => e.role !== "driver").length;
  const onClock = employees.filter((e) => e.clock_status !== "clocked_out").length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.detail ?? "Failed to create employee"); return; }
      setShowModal(false);
      setForm(EMPTY_FORM);
      router.refresh();
    } catch {
      setFormError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageShell
      title="Employees"
      subtitle="Team accounts & role management"
      action={
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Employee
        </button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total",        value: employees.length, color: "text-blue-400" },
          { label: "Drivers",      value: drivers,          color: "text-orange-400" },
          { label: "Admins",       value: admins,           color: "text-purple-400" },
          { label: "On the Clock", value: onClock,          color: "text-green-400" },
        ].map((s) => (
          <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <p className="text-xs text-zinc-400 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Employee list */}
      {employees.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-zinc-300 font-semibold mb-1">No employees yet</p>
          <p className="text-zinc-500 text-sm mb-4">Add team members to manage access and time tracking</p>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
            Add Employee
          </button>
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          {employees.map((emp, i) => (
            <div key={emp.id} className={`flex items-center justify-between px-4 py-3.5 ${i > 0 ? "border-t border-zinc-800" : ""}`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-zinc-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {emp.first_name[0]}{emp.last_name[0]}
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{emp.first_name} {emp.last_name}</p>
                  <p className="text-zinc-500 text-xs">{emp.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${ROLE_STYLE[emp.role]}`}>
                  {emp.role}
                </span>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${CLOCK_STYLE[emp.clock_status]}`}>
                  {CLOCK_LABEL[emp.clock_status]}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create employee modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-bold text-lg">Add Employee</h2>
              <button onClick={() => { setShowModal(false); setFormError(""); }} className="text-zinc-500 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">First Name</label>
                  <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Last Name</label>
                  <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Phone</label>
                <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="driver">Driver</option>
                  <option value="dispatcher">Dispatcher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Temporary Password</label>
                <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {formError && <p className="text-red-400 text-sm">{formError}</p>}
              <button type="submit" disabled={saving}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors mt-2">
                {saving ? "Creating…" : "Create Employee"}
              </button>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
}
