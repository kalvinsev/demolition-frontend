"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PageShell from "@/components/PageShell";
import type { Container, ContainerStatus, ContainerSize, Employee } from "@/types";

const SIZES: ContainerSize[] = ["10yd", "15yd", "20yd", "30yd", "40yd"];
const STATUSES: ContainerStatus[] = ["available", "in_use", "pickup_requested", "overdue", "maintenance", "retired"];

const STATUS_STYLE: Record<ContainerStatus, string> = {
  available:        "bg-green-500/15 text-green-400",
  in_use:           "bg-orange-500/15 text-orange-400",
  pickup_requested: "bg-purple-500/15 text-purple-400",
  overdue:          "bg-red-500/15 text-red-400",
  maintenance:      "bg-yellow-500/15 text-yellow-400",
  retired:          "bg-zinc-700 text-zinc-400",
};

const STATUS_LABEL: Record<ContainerStatus, string> = {
  available:        "Available",
  in_use:           "In Use",
  pickup_requested: "Pickup Requested",
  overdue:          "Overdue",
  maintenance:      "Maintenance",
  retired:          "Retired",
};

const EMPTY_FORM = { container_number: "", size: "20yd" as ContainerSize, notes: "", condition: "", year_manufactured: "", last_driver_id: "" };

interface Props {
  containers: Container[];
  employees: Employee[];
}

export default function ContainersClient({ containers, employees }: Props) {
  const router = useRouter();

  const drivers = employees.filter((e) => e.role === "driver" && e.is_active);

  const [showAdd, setShowAdd]     = useState(false);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [formError, setFormError] = useState("");

  const [editTarget, setEditTarget]     = useState<Container | null>(null);
  const [newStatus, setNewStatus]       = useState<ContainerStatus>("available");
  const [newDriverId, setNewDriverId]   = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError]   = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Container | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const byStatus = (s: ContainerStatus) => containers.filter((c) => c.status === s).length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const body: Record<string, string> = { container_number: form.container_number, size: form.size };
      if (form.notes)             body.notes = form.notes;
      if (form.condition)         body.condition = form.condition;
      if (form.year_manufactured) body.year_manufactured = form.year_manufactured;
      if (form.last_driver_id)    body.last_driver_id = form.last_driver_id;

      const res = await fetch("/api/containers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setFormError(data.detail ?? "Failed to create container"); return; }
      setShowAdd(false);
      setForm(EMPTY_FORM);
      router.refresh();
    } catch {
      setFormError("Network error");
    } finally {
      setSaving(false);
    }
  }

  function openEdit(c: Container) {
    setEditTarget(c);
    setNewStatus(c.status);
    setNewDriverId(c.last_driver_id ?? "");
    setStatusError("");
  }

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setStatusSaving(true);
    setStatusError("");
    try {
      const body: Record<string, string | null> = { status: newStatus };
      body.last_driver_id = newDriverId || null;

      const res = await fetch(`/api/containers/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setStatusError(data.detail ?? "Failed to update"); return; }
      setEditTarget(null);
      router.refresh();
    } catch {
      setStatusError("Network error");
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/containers/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        alert(data.detail ?? "Failed to delete container");
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    } catch {
      alert("Network error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageShell
      title="Containers"
      subtitle="Fleet inventory & status management"
      action={
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Container
        </button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
        {STATUSES.map((s) => (
          <div key={s} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <p className="text-xs text-zinc-500 mb-1 truncate">{STATUS_LABEL[s]}</p>
            <p className={`text-2xl font-bold ${STATUS_STYLE[s].split(" ")[1]}`}>{byStatus(s)}</p>
          </div>
        ))}
      </div>

      {/* Container list */}
      {containers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-zinc-300 font-semibold mb-1">No containers yet</p>
          <p className="text-zinc-500 text-sm mb-4">Add your first container to start tracking the fleet</p>
          <button onClick={() => setShowAdd(true)} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
            Add Container
          </button>
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          {containers.map((c, i) => (
            <div key={c.id} className={`flex items-center justify-between px-4 py-3.5 gap-3 ${i > 0 ? "border-t border-zinc-800" : ""}`}>
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold">{c.container_number}</p>
                <p className="text-zinc-500 text-xs">
                  {c.size}
                  {c.last_driver ? ` · ${c.last_driver.first_name} ${c.last_driver.last_name}` : ""}
                  {c.current_address ? ` · ${c.current_address}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_STYLE[c.status]}`}>
                  {STATUS_LABEL[c.status]}
                </span>
                <button
                  onClick={() => openEdit(c)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-700 hover:text-white transition-colors"
                  title="Edit"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                  </svg>
                </button>
                <button
                  onClick={() => setDeleteTarget(c)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:bg-red-500/15 hover:text-red-400 transition-colors"
                  title="Delete"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add container modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-bold text-lg">Add Container</h2>
              <button onClick={() => { setShowAdd(false); setFormError(""); }} className="text-zinc-500 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Container Number <span className="text-red-400">*</span></label>
                <input required placeholder="e.g. C-042" value={form.container_number}
                  onChange={(e) => setForm({ ...form, container_number: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Size <span className="text-red-400">*</span></label>
                <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value as ContainerSize })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Last Driver</label>
                <select value={form.last_driver_id} onChange={(e) => setForm({ ...form, last_driver_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">— None —</option>
                  {drivers.map((d) => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Year Manufactured</label>
                  <input placeholder="e.g. 2018" maxLength={4} value={form.year_manufactured}
                    onChange={(e) => setForm({ ...form, year_manufactured: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Condition</label>
                  <input placeholder="e.g. Good" value={form.condition}
                    onChange={(e) => setForm({ ...form, condition: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Notes</label>
                <textarea rows={2} placeholder="Optional notes..." value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
              </div>
              {formError && <p className="text-red-400 text-sm">{formError}</p>}
              <button type="submit" disabled={saving}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors mt-2">
                {saving ? "Creating…" : "Create Container"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-white font-bold text-lg">Edit Container</h2>
                <p className="text-zinc-400 text-sm">{editTarget.container_number} · {editTarget.size}</p>
              </div>
              <button onClick={() => setEditTarget(null)} className="text-zinc-500 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleStatusUpdate} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 mb-2 block">Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {STATUSES.map((s) => (
                    <button key={s} type="button" onClick={() => setNewStatus(s)}
                      className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-colors text-left ${
                        newStatus === s ? `${STATUS_STYLE[s]} border-current` : "border-zinc-700 text-zinc-400 hover:border-zinc-500"
                      }`}>
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Last Driver</label>
                <select value={newDriverId} onChange={(e) => setNewDriverId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">— None —</option>
                  {drivers.map((d) => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}
                </select>
              </div>
              {statusError && <p className="text-red-400 text-sm">{statusError}</p>}
              <button type="submit" disabled={statusSaving}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm transition-colors">
                {statusSaving ? "Saving…" : "Save Changes"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <h2 className="text-white font-bold text-lg mb-2">Delete Container?</h2>
            <p className="text-zinc-400 text-sm mb-6">
              This will permanently delete <span className="text-white font-medium">{deleteTarget.container_number}</span> ({deleteTarget.size}). This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-zinc-700 text-zinc-300 hover:border-zinc-500 text-sm font-semibold transition-colors">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors">
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
