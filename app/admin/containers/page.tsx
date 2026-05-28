import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { apiFetch } from "@/lib/api";
import ContainersClient from "@/components/ContainersClient";
import type { Container, Employee } from "@/types";

export const dynamic = "force-dynamic";

export default async function ContainersPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  let containers: Container[] = [];
  let employees: Employee[] = [];
  try {
    [containers, employees] = await Promise.all([
      apiFetch<Container[]>("/containers/", session.access_token),
      apiFetch<Employee[]>("/employees/", session.access_token),
    ]);
  } catch { /* empty */ }

  return <ContainersClient containers={containers} employees={employees} />;
}
