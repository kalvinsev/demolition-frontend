import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { apiFetch } from "@/lib/api";
import ClockCard from "@/components/ClockCard";
import type { Employee, TimeEntry } from "@/types";

export const dynamic = "force-dynamic";

export default async function EmployeePage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  let employee: Employee | null = null;
  try {
    employee = await apiFetch<Employee>("/employees/me", session.access_token);
  } catch {
    redirect("/login");
  }

  // Admins/dispatchers don't belong here
  if (employee && (employee.role === "admin" || employee.role === "dispatcher")) {
    redirect("/admin/map");
  }

  let activeEntry: TimeEntry | null = null;
  try {
    activeEntry = await apiFetch<TimeEntry | null>("/time-entries/active", session.access_token);
  } catch {
    // non-fatal
  }

  let recentEntries: TimeEntry[] = [];
  try {
    recentEntries = await apiFetch<TimeEntry[]>("/time-entries/my-entries?days=7", session.access_token);
  } catch {
    // non-fatal
  }

  return (
    <ClockCard
      employee={employee!}
      activeEntry={activeEntry}
      recentEntries={recentEntries}
    />
  );
}
