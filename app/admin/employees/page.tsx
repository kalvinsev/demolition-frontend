import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { apiFetch } from "@/lib/api";
import EmployeesClient from "@/components/EmployeesClient";
import type { EmployeeWithStatus } from "@/types";

export const dynamic = "force-dynamic";

export default async function EmployeesPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  let employees: EmployeeWithStatus[] = [];
  try {
    employees = await apiFetch<EmployeeWithStatus[]>("/employees/with-status", session.access_token);
  } catch { /* empty */ }

  return <EmployeesClient employees={employees} />;
}
