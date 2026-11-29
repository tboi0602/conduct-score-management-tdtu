"use client";

import { DashboardEmpty, DashboardPanel } from "@/components/admin/dashboard/DashboardPanel";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";
import type { DashboardSummary } from "@/types/attendance";

const MAX_ROWS = 8;

/** Average score per faculty (global scope) or per class (faculty scope), as labelled bars. */
export function DashboardComparison({ data }: { data: DashboardSummary }) {
  const { t, numberLocale } = useDashboardText();
  // Units without students have no meaningful average; leave them out of the ranking.
  const rows = data.comparison
    .filter((row) => row.students > 0)
    .sort((a, b) => b.averageScore - a.averageScore)
    .slice(0, MAX_ROWS);

  return (
    <DashboardPanel title={data.scope === "GLOBAL" ? t.avgScoreByFaculty : t.avgScoreByClass}>
      {rows.length === 0 ? (
        <DashboardEmpty message={t.noChartData} />
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="min-w-0 truncate font-medium text-[#263b58]">{row.name}</span>
                <span className="shrink-0 font-semibold text-[#102a50] tabular-nums">
                  {row.averageScore.toLocaleString(numberLocale)}
                  <span className="ml-1 font-normal text-[#8a9ab0]">
                    · {row.students.toLocaleString(numberLocale)} {t.studentsLower}
                  </span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#edf2f8]">
                <div
                  className="h-full rounded-full bg-[#154a9b]"
                  style={{ width: `${Math.max(0, Math.min(100, row.averageScore))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardPanel>
  );
}
