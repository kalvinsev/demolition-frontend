interface StatCardProps {
  label: string;
  value: string | number;
  color?: "blue" | "green" | "orange" | "red" | "purple" | "yellow";
}

const colorMap = {
  blue:   "bg-blue-500/10 text-blue-400 border-blue-500/20",
  green:  "bg-green-500/10 text-green-400 border-green-500/20",
  orange: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  red:    "bg-red-500/10 text-red-400 border-red-500/20",
  purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  yellow: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
};

export default function StatCard({ label, value, color = "blue" }: StatCardProps) {
  return (
    <div className={`rounded-xl border p-4 ${colorMap[color]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70 mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
