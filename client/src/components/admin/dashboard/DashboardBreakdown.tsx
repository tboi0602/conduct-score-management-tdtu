"use client";

import { DashboardEmpty, DashboardPanel } from "@/components/admin/dashboard/DashboardPanel";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";

export interface BreakdownItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

/** A single 100% stacked bar with a legend row per segment (count + share). */
export function DashboardBreakdown({
  title,
  totalLabel,
  items,
}: {
  title: string;
  totalLabel: string;
  items: BreakdownItem[];
}) {
  const { t, numberLocale } = useDashboardText();
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const share = (value: number) => (total ? Math.round((value / total) * 100) : 0);

  return (
    <DashboardPanel
      title={title}
      action={
        <span className="shrink-0 text-right">
          <span className="block text-lg font-bold leading-none text-[#102a50] tabular-nums">
            {total.toLocaleString(numberLocale)}
          </span>
          <span className="text-[11px] text-[#8a9ab0]">{totalLabel}</span>
        </span>
      }
    >
      {total === 0 ? (
        <DashboardEmpty message={t.noChartData} />
      ) : (
        <>
          <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-[#edf2f8]">
            {items
              .filter((item) => item.value > 0)
              .map((item) => (
                <div
                  key={item.key}
                  className="h-full first:rounded-l-full last:rounded-r-full"
                  style={{ width: `${(item.value / total) * 100}%`, backgroundColor: item.color }}
                />
              ))}
          </div>
          <ul className="mt-4 space-y-2.5">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-2.5 text-xs">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                <span className="min-w-0 flex-1 truncate text-[#40546f]">{item.label}</span>
                <span className="font-semibold text-[#102a50] tabular-nums">
                  {item.value.toLocaleString(numberLocale)}
                </span>
                <span className="w-10 text-right text-[#8a9ab0] tabular-nums">
                  {share(item.value)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </DashboardPanel>
  );
}
