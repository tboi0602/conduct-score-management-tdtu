"use client";

interface TooltipEntry {
  name?: string | number;
  value?: string | number;
  color?: string;
  dataKey?: string | number;
}

/** Recharts tooltip content styled like the rest of the admin UI. */
export function DashboardChartTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string | number;
  payload?: TooltipEntry[];
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-xl border border-[#dde6f0] bg-white px-3 py-2 text-xs shadow-lg shadow-[#102a50]/10">
      {label !== undefined && label !== "" ? (
        <p className="mb-1.5 font-semibold text-[#102a50]">{label}</p>
      ) : null}
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li key={String(entry.dataKey ?? entry.name)} className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color ?? "#154a9b" }}
            />
            <span className="flex-1 text-[#52647d]">{entry.name}</span>
            <span className="font-semibold text-[#102a50] tabular-nums">{entry.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
