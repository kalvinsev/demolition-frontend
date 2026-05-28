import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { apiFetch } from "@/lib/api";
import ContainerMap from "@/components/ContainerMap";
import type { ContainerMapPin, Employee } from "@/types";

export const dynamic = "force-dynamic";

export default async function MapPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) redirect("/login");

  let pins: ContainerMapPin[] = [];
  let employees: Employee[] = [];
  try {
    [pins, employees] = await Promise.all([
      apiFetch<ContainerMapPin[]>("/containers/map-pins", session.access_token),
      apiFetch<Employee[]>("/employees/", session.access_token),
    ]);
  } catch {
    // Non-fatal — show empty map
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header — hidden on mobile so map fills screen edge-to-edge */}
      <div className="hidden md:flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-white">Map</h1>
          <p className="text-sm text-zinc-400">
            Live fleet view — Los Angeles Area
          </p>
        </div>
      </div>

      {/* Map — fills remaining height */}
      <div className="flex-1 relative min-h-0">
        <ContainerMap pins={pins} employees={employees} />
      </div>
    </div>
  );
}
