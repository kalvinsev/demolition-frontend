import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminSidebar from "@/components/AdminSidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="flex h-dvh bg-zinc-950 text-white overflow-hidden" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <AdminSidebar userEmail={user.email ?? ""} />
      {/* pb-16 on mobile gives space above the bottom nav */}
      <main className="flex-1 overflow-hidden flex flex-col pb-16 md:pb-0">
        {children}
      </main>
    </div>
  );
}
