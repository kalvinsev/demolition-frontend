import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { apiFetch } from "@/lib/api";
import TimeClient from "@/components/TimeClient";
import type { TimeEntry, EmployeeWithStatus } from "@/types";

export const dynamic = "force-dynamic";

export default async function TimePage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  let entries: TimeEntry[] = [];
  let employees: EmployeeWithStatus[] = [];
  try {
    entries = await apiFetch<TimeEntry[]>("/time-entries/?limit=200", session.access_token);
    employees = await apiFetch<EmployeeWithStatus[]>("/employees/with-status", session.access_token);
  } catch { /* empty */ }

  return <TimeClient entries={entries} employees={employees} />;
}
