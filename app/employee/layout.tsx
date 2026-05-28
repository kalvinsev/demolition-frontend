export default function EmployeeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-zinc-900 flex flex-col" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      {children}
    </div>
  );
}
