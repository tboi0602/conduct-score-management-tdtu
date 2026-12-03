export function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[#dce4ef] bg-white px-4 py-3">
      <span className="block text-xs font-semibold text-[#66758a]">{label}</span>
      <span className="mt-1 block text-2xl font-bold tabular-nums text-[#102a50]">{value}</span>
    </div>
  );
}
