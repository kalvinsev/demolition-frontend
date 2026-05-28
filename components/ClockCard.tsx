"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Employee, TimeEntry } from "@/types";

interface Props {
  employee: Employee;
  activeEntry: TimeEntry | null;
  recentEntries: TimeEntry[];
}

type ClockState = "clocked_out" | "clocked_in" | "on_break";

function getState(entry: TimeEntry | null): ClockState {
  if (!entry || entry.clock_out) return "clocked_out";
  if (entry.break_start && !entry.break_end) return "on_break";
  return "clocked_in";
}

function elapsed(from: string): string {
  const secs = Math.floor((Date.now() - new Date(from).getTime()) / 1000);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

export default function ClockCard({ employee, activeEntry: initialEntry, recentEntries }: Props) {
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }
  const [entry, setEntry] = useState<TimeEntry | null>(initialEntry);
  const [state, setState] = useState<ClockState>(getState(initialEntry));
  const [, setTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const getLocation = (): Promise<{ latitude: number; longitude: number } | null> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 8000 }
      );
    });

  const doAction = useCallback(async (action: string) => {
    setLoading(true);
    setError("");
    const loc = await getLocation();
    try {
      const res = await fetch("/api/clock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...loc }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.detail ?? "Something went wrong"); return; }
      setEntry(data);
      setState(getState(data));
      router.refresh();
    } catch {
      setError("Network error — try again");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const today = new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  const todayEntries = recentEntries.filter(
    (e) => new Date(e.clock_in).toDateString() === new Date().toDateString()
  );
  const todayHours = todayEntries.reduce((sum, e) => sum + (e.total_hours ?? 0), 0);
  const weekHours = recentEntries.reduce((sum, e) => sum + (e.total_hours ?? 0), 0);

  const stateConfig = {
    clocked_out: { label: "Clocked Out", color: "text-zinc-400", dot: "bg-zinc-500" },
    clocked_in:  { label: "Clocked In",  color: "text-green-400", dot: "bg-green-500 animate-pulse" },
    on_break:    { label: "On Break",    color: "text-yellow-400", dot: "bg-yellow-500 animate-pulse" },
  }[state];

  return (
    <div className="flex flex-col flex-1 px-4 py-6 max-w-md mx-auto w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-zinc-400 text-sm">{today}</p>
          <h1 className="text-white font-bold text-xl">
            Hey, {employee.first_name} 👋
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
            {employee.first_name[0]}{employee.last_name[0]}
          </div>
          <button
            onClick={handleLogout}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Log out"
          >
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
          </button>
        </div>
      </div>

      {/* Status card */}
      <div className="bg-zinc-800 rounded-2xl p-6 mb-4 border border-zinc-700">
        <div className="flex items-center gap-2 mb-4">
          <div className={`w-2.5 h-2.5 rounded-full ${stateConfig.dot}`} />
          <span className={`text-sm font-semibold ${stateConfig.color}`}>{stateConfig.label}</span>
        </div>

        {state === "clocked_out" && (
          <p className="text-zinc-500 text-sm">Clock in to start tracking your time.</p>
        )}

        {state === "clocked_in" && entry && (
          <div>
            <p className="text-zinc-400 text-xs mb-1">Time on shift</p>
            <p className="text-4xl font-mono font-bold text-white">{elapsed(entry.clock_in)}</p>
            <p className="text-zinc-500 text-xs mt-2">Clocked in at {fmtTime(entry.clock_in)}</p>
          </div>
        )}

        {state === "on_break" && entry?.break_start && (
          <div>
            <p className="text-zinc-400 text-xs mb-1">Break time</p>
            <p className="text-4xl font-mono font-bold text-yellow-400">{elapsed(entry.break_start)}</p>
            <p className="text-zinc-500 text-xs mt-2">Break started at {fmtTime(entry.break_start)}</p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col gap-3 mb-6">
        {state === "clocked_out" && (
          <button
            onClick={() => doAction("clock-in")}
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-bold text-lg transition-colors"
          >
            {loading ? "Getting location…" : "Clock In"}
          </button>
        )}

        {state === "clocked_in" && (
          <>
            <button
              onClick={() => doAction("break-start")}
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-yellow-600 hover:bg-yellow-500 disabled:opacity-50 text-white font-bold text-lg transition-colors"
            >
              {loading ? "…" : "Start Break"}
            </button>
            <button
              onClick={() => doAction("clock-out")}
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 text-white font-bold text-lg transition-colors"
            >
              {loading ? "…" : "Clock Out"}
            </button>
          </>
        )}

        {state === "on_break" && (
          <button
            onClick={() => doAction("break-end")}
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-lg transition-colors"
          >
            {loading ? "…" : "End Break"}
          </button>
        )}
      </div>

      {/* Today's summary */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-zinc-800 rounded-2xl p-4 border border-zinc-700">
          <p className="text-zinc-400 text-xs mb-1">Today</p>
          <p className="text-white font-bold text-xl">{todayHours.toFixed(1)}h</p>
        </div>
        <div className="bg-zinc-800 rounded-2xl p-4 border border-zinc-700">
          <p className="text-zinc-400 text-xs mb-1">This Week</p>
          <p className="text-white font-bold text-xl">{weekHours.toFixed(1)}h</p>
        </div>
      </div>

      {/* Recent entries */}
      {recentEntries.length > 0 && (
        <div className="bg-zinc-800 rounded-2xl border border-zinc-700 overflow-hidden">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide px-4 pt-4 pb-2">Recent</p>
          {recentEntries.slice(0, 5).map((e) => (
            <div key={e.id} className="flex items-center justify-between px-4 py-3 border-t border-zinc-700/50">
              <div>
                <p className="text-white text-sm font-medium">{fmtDate(e.clock_in)}</p>
                <p className="text-zinc-500 text-xs">
                  {fmtTime(e.clock_in)} → {e.clock_out ? fmtTime(e.clock_out) : "active"}
                  {e.break_minutes ? ` · ${e.break_minutes}m break` : ""}
                </p>
              </div>
              <p className="text-zinc-300 text-sm font-semibold">
                {e.total_hours != null ? `${e.total_hours}h` : "—"}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
