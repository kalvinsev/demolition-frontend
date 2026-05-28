import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const params = new URLSearchParams();
  const start = searchParams.get("period_start");
  const end = searchParams.get("period_end");
  if (start) params.set("period_start", start);
  if (end) params.set("period_end", end);

  const upstream = await fetch(`${API}/time-entries/payroll-report?${params}`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });

  const data = await upstream.json();
  return NextResponse.json(data, { status: upstream.status });
}
