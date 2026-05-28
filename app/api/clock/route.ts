import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { action, latitude, longitude, notes } = await req.json();

  const endpoints: Record<string, string> = {
    "clock-in":    "/time-entries/clock-in",
    "clock-out":   "/time-entries/clock-out",
    "break-start": "/time-entries/break-start",
    "break-end":   "/time-entries/break-end",
  };

  const path = endpoints[action];
  if (!path) return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  const upstream = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ latitude, longitude, notes }),
  });

  const data = await upstream.json();
  return NextResponse.json(data, { status: upstream.status });
}
