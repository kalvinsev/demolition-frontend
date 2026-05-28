"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import mapboxgl from "mapbox-gl";
import { createClient } from "@/lib/supabase/client";
import type { ContainerMapPin, ContainerStatus, ContainerSize, Employee } from "@/types";

const STATUS_COLOR: Record<ContainerStatus, string> = {
  available:        "#22c55e",
  in_use:           "#f97316",
  pickup_requested: "#a855f7",
  overdue:          "#ef4444",
  maintenance:      "#eab308",
  retired:          "#6b7280",
};

const STATUS_LABEL: Record<ContainerStatus, string> = {
  available:        "Available",
  in_use:           "In Use",
  pickup_requested: "Pickup Requested",
  overdue:          "Overdue",
  maintenance:      "Maintenance",
  retired:          "Retired",
};

const STATUS_STYLE: Record<ContainerStatus, string> = {
  available:        "bg-green-500/15 text-green-400",
  in_use:           "bg-orange-500/15 text-orange-400",
  pickup_requested: "bg-purple-500/15 text-purple-400",
  overdue:          "bg-red-500/15 text-red-400",
  maintenance:      "bg-yellow-500/15 text-yellow-400",
  retired:          "bg-zinc-700 text-zinc-400",
};

const SIZES: ContainerSize[] = ["10yd", "15yd", "20yd", "30yd", "40yd"];
const STATUSES: ContainerStatus[] = ["available", "in_use", "pickup_requested", "overdue", "maintenance", "retired"];
const EMPTY_FORM = { container_number: "", size: "20yd" as ContainerSize, notes: "", condition: "", year_manufactured: "", last_driver_id: "" };

interface Props {
  pins: ContainerMapPin[];
  employees: Employee[];
}

export default function ContainerMap({ pins, employees }: Props) {
  const drivers = employees.filter((e) => e.role === "driver" && e.is_active);
  const router = useRouter();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [selected, setSelected] = useState<ContainerMapPin | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);

  // Add container
  const [showAdd, setShowAdd]     = useState(false);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [formError, setFormError] = useState("");

  // Change status
  const [showStatus, setShowStatus]     = useState(false);
  const [newStatus, setNewStatus]       = useState<ContainerStatus>("available");
  const [newDriverId, setNewDriverId]   = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError]   = useState("");

  // Inline address editing
  const [editingAddress, setEditingAddress] = useState(false);
  const [newAddress, setNewAddress]         = useState("");
  const [addressSaving, setAddressSaving]   = useState(false);
  const [addressError, setAddressError]     = useState("");

  // Delete
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting]     = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [-118.2437, 34.0522],
      zoom: 10,
    });


    map.on("load", () => {
      pins.forEach((pin) => {
        if (pin.latitude == null || pin.longitude == null) return;

        const color = STATUS_COLOR[pin.status];

        const wrapper = document.createElement("div");
        wrapper.style.cssText = `position:relative;width:0;height:0;cursor:pointer;`;

        const el = document.createElement("div");
        el.style.cssText = `
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: ${color};
          border: 2.5px solid white;
          box-shadow: 0 2px 10px rgba(0,0,0,0.5);
          position: absolute;
          top: -11px;
          left: -11px;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
          will-change: transform;
        `;

        wrapper.appendChild(el);

        wrapper.addEventListener("mouseenter", () => {
          el.style.transform = "scale(1.3)";
          el.style.boxShadow = "0 4px 16px rgba(0,0,0,0.65)";
        });
        wrapper.addEventListener("mouseleave", () => {
          el.style.transform = "scale(1)";
          el.style.boxShadow = "0 2px 10px rgba(0,0,0,0.5)";
        });
        wrapper.addEventListener("click", () => { setSelected(pin); setEditingAddress(false); });

        new mapboxgl.Marker({ element: wrapper, anchor: "center" })
          .setLngLat([pin.longitude, pin.latitude])
          .addTo(map);
      });
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => { map.resize(); });
    if (mapContainerRef.current) ro.observe(mapContainerRef.current);

    return () => { ro.disconnect(); map.remove(); mapRef.current = null; };
  }, [pins]);

  const visibleStatuses = (Object.keys(STATUS_COLOR) as ContainerStatus[]).filter(
    (s) => s !== "retired"
  );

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

  function openStatusModal(pin: ContainerMapPin) {
    setNewStatus(pin.status);
    setNewDriverId("");
    setStatusError("");
    setShowStatus(true);
  }

  function startEditingAddress() {
    setNewAddress(selected?.current_address ?? "");
    setAddressError("");
    setEditingAddress(true);
  }

  async function saveAddress() {
    if (!selected) return;
    setAddressSaving(true);
    setAddressError("");
    try {
      const res = await fetch(`/api/containers/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_address: newAddress.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) { setAddressError(data.detail ?? "Failed to update address"); return; }
      setEditingAddress(false);
      router.refresh();
    } catch {
      setAddressError("Network error");
    } finally {
      setAddressSaving(false);
    }
  }

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setStatusSaving(true);
    setStatusError("");
    try {
      const body: Record<string, string | null> = { status: newStatus };
      body.last_driver_id = newDriverId || null;
      const res = await fetch(`/api/containers/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) { setStatusError(data.detail ?? "Failed to update status"); return; }
      setShowStatus(false);
      setSelected(null);
      router.refresh();
    } catch {
      setStatusError("Network error");
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/containers/${selected.id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        alert(data.detail ?? "Failed to delete container");
        return;
      }
      setShowDelete(false);
      setSelected(null);
      router.refresh();
    } catch {
      alert("Network error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="absolute inset-0">
      <div ref={mapContainerRef} className="absolute inset-0" />

      {/* ── Top-left: container count + Add button ──────── */}
      <div className="absolute top-3 left-3 flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 rounded-xl px-3.5 py-2 shadow-lg">
          <p className="text-sm font-semibold text-white leading-tight">{pins.length} Containers</p>
          <p className="text-xs text-zinc-400">Los Angeles Area</p>
        </div>
        <button
          onClick={() => { setShowAdd(true); setFormError(""); }}
          className="sm:hidden inline-flex items-center bg-blue-600/90 backdrop-blur-sm border border-blue-500/50 rounded-xl p-2 shadow-lg hover:bg-blue-600 transition-colors w-fit"
          title="Add container"
        >
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </button>
        <button
          onClick={() => { setShowAdd(true); setFormError(""); }}
          className="hidden sm:flex items-center gap-1.5 bg-blue-600/90 backdrop-blur-sm border border-blue-500/50 rounded-xl px-3 py-2 shadow-lg hover:bg-blue-600 transition-colors"
          title="Add container"
        >
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <span className="text-xs font-semibold text-white">Add Container</span>
        </button>
      </div>

      {/* ── Top-right: live badge + sign out (mobile) ──── */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 rounded-xl px-3 py-2 shadow-lg">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-medium text-zinc-300">Live</span>
        </div>
        <button
          onClick={handleSignOut}
          className="md:hidden flex items-center gap-1.5 bg-red-500/90 backdrop-blur-sm rounded-xl px-3 py-2 shadow-lg"
        >
          <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
          </svg>
          <span className="text-xs font-semibold text-white">Sign Out</span>
        </button>
      </div>

      {/* ── Legend ───────────────────────────────────────── */}
      <div className="absolute left-3 md:bottom-2" style={{ bottom: "calc(40px)" }}>
        <button
          onClick={() => setLegendOpen((o) => !o)}
          className="md:hidden flex items-center gap-2 bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 rounded-xl px-3 py-2 shadow-lg"
        >
          <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="3" />
            <path strokeLinecap="round" d="M3 12h2m14 0h2M12 3v2m0 14v2" />
          </svg>
          <span className="text-xs font-medium text-zinc-300">Legend</span>
        </button>

        {legendOpen && (
          <div className="md:hidden absolute bottom-10 left-0 bg-zinc-900/95 backdrop-blur-sm border border-zinc-700 rounded-xl p-3 shadow-xl w-44">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Status</p>
            {visibleStatuses.map((status) => (
              <div key={status} className="flex items-center gap-2 py-0.5">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLOR[status] }} />
                <span className="text-xs text-zinc-300">{STATUS_LABEL[status]}</span>
              </div>
            ))}
          </div>
        )}

        <div className="hidden md:block bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 rounded-xl p-3 shadow-lg">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Status</p>
          {visibleStatuses.map((status) => (
            <div key={status} className="flex items-center gap-2 py-0.5">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLOR[status] }} />
              <span className="text-xs text-zinc-300">{STATUS_LABEL[status]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Selected container detail panel ─────────────── */}
      {selected && (
        <>
          {/* Mobile: centered modal */}
          <div className="md:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-5 shadow-2xl">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">Container</p>
                  <p className="text-xl font-bold text-white">{selected.container_number}</p>
                </div>
                <button onClick={() => { setSelected(null); setEditingAddress(false); }} className="text-zinc-500 active:text-white p-1">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="bg-zinc-800 rounded-xl p-3">
                  <p className="text-xs text-zinc-400 mb-1">Status</p>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[selected.status] + "25", color: STATUS_COLOR[selected.status] }}>
                    {STATUS_LABEL[selected.status]}
                  </span>
                </div>
                <div className="bg-zinc-800 rounded-xl p-3">
                  <p className="text-xs text-zinc-400 mb-1">Size</p>
                  <p className="text-sm font-semibold text-white">{selected.size}</p>
                </div>
              </div>
              <div className="bg-zinc-800 rounded-xl p-3 mb-3">
                <p className="text-xs text-zinc-400 mb-1">Last Driver</p>
                <p className="text-sm font-semibold text-white">
                  {selected.last_driver ? `${selected.last_driver.first_name} ${selected.last_driver.last_name}` : "—"}
                </p>
              </div>
              <div
                className="bg-zinc-800 rounded-xl p-3 mb-3 cursor-pointer hover:bg-zinc-700 transition-colors"
                onClick={() => { if (!editingAddress) startEditingAddress(); }}
              >
                <p className="text-xs text-zinc-400 mb-1">Address</p>
                {editingAddress ? (
                  <div onClick={(e) => e.stopPropagation()}>
                    <input
                      autoFocus
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveAddress(); if (e.key === "Escape") setEditingAddress(false); }}
                      placeholder="Enter address…"
                      className="w-full bg-zinc-700 border border-zinc-600 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                    />
                    {addressError && <p className="text-red-400 text-xs mb-2">{addressError}</p>}
                    <div className="flex gap-2">
                      <button onClick={saveAddress} disabled={addressSaving}
                        className="flex-1 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors">
                        {addressSaving ? "Saving…" : "Save"}
                      </button>
                      <button onClick={() => setEditingAddress(false)}
                        className="flex-1 py-1.5 rounded-lg border border-zinc-600 text-zinc-300 text-xs font-semibold transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-white">
                    {selected.current_address ?? <span className="text-zinc-500 italic">Tap to set address</span>}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => openStatusModal(selected)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-zinc-700 hover:bg-zinc-600 text-white text-sm font-medium transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                  </svg>
                  Status
                </button>
                <button onClick={() => setShowDelete(true)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 text-sm font-medium transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                  Delete
                </button>
              </div>
            </div>
          </div>

          {/* Desktop: floating card */}
          <div className="hidden md:block absolute top-3 right-3 w-72 bg-zinc-900/95 backdrop-blur-sm border border-zinc-700 rounded-xl p-4 shadow-xl z-10">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">Container</p>
                <p className="text-lg font-bold text-white">{selected.container_number}</p>
              </div>
              <button onClick={() => { setSelected(null); setEditingAddress(false); }} className="text-zinc-500 hover:text-white transition-colors mt-0.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-2.5 mb-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400">Status</span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: STATUS_COLOR[selected.status] + "25", color: STATUS_COLOR[selected.status] }}>
                  {STATUS_LABEL[selected.status]}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400">Size</span>
                <span className="text-sm text-white font-medium">{selected.size}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-400">Last Driver</span>
                <span className="text-sm text-white font-medium">
                  {selected.last_driver ? `${selected.last_driver.first_name} ${selected.last_driver.last_name}` : "—"}
                </span>
              </div>
              <div
                className="pt-2 border-t border-zinc-700 cursor-pointer group"
                onClick={() => { if (!editingAddress) startEditingAddress(); }}
              >
                <p className="text-xs text-zinc-400 mb-1 flex items-center gap-1">
                  Address
                  {!editingAddress && (
                    <svg className="w-3 h-3 text-zinc-600 group-hover:text-zinc-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                    </svg>
                  )}
                </p>
                {editingAddress ? (
                  <div onClick={(e) => e.stopPropagation()}>
                    <input
                      autoFocus
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveAddress(); if (e.key === "Escape") setEditingAddress(false); }}
                      placeholder="Enter address…"
                      className="w-full bg-zinc-800 border border-zinc-600 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                    />
                    {addressError && <p className="text-red-400 text-xs mb-2">{addressError}</p>}
                    <div className="flex gap-2">
                      <button onClick={saveAddress} disabled={addressSaving}
                        className="flex-1 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors">
                        {addressSaving ? "Saving…" : "Save"}
                      </button>
                      <button onClick={() => setEditingAddress(false)}
                        className="flex-1 py-1.5 rounded-lg border border-zinc-600 text-zinc-300 text-xs font-semibold transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-white group-hover:text-zinc-300 transition-colors">
                    {selected.current_address ?? <span className="text-zinc-500 italic">Click to set address</span>}
                  </p>
                )}
              </div>
              {selected.latitude && selected.longitude && (
                <a href={`https://maps.google.com/?q=${selected.latitude},${selected.longitude}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                  </svg>
                  Open in Google Maps
                </a>
              )}
            </div>
            <div className="flex gap-2 pt-3 border-t border-zinc-700">
              <button onClick={() => openStatusModal(selected)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-white text-xs font-medium transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                </svg>
                Change Status
              </button>
              <button onClick={() => setShowDelete(true)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-medium transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
                Delete
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── Add container modal ──────────────────────────── */}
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

      {/* ── Change status modal ──────────────────────────── */}
      {showStatus && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-white font-bold text-lg">Update Status</h2>
                <p className="text-zinc-400 text-sm">{selected.container_number} · {selected.size}</p>
              </div>
              <button onClick={() => setShowStatus(false)} className="text-zinc-500 hover:text-white">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleStatusUpdate} className="space-y-4">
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
                {statusSaving ? "Saving…" : "Save"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete confirmation modal ────────────────────── */}
      {showDelete && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <h2 className="text-white font-bold text-lg mb-2">Delete Container?</h2>
            <p className="text-zinc-400 text-sm mb-6">
              This will permanently delete <span className="text-white font-medium">{selected.container_number}</span> ({selected.size}). This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowDelete(false)}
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
    </div>
  );
}
