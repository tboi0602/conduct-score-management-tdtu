"use client";

import { DashboardEmpty, DashboardPanel } from "@/components/admin/dashboard/DashboardPanel";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";
import type { DashboardSummary } from "@/types/attendance";

export function DashboardTopEvents({ events }: { events: DashboardSummary["topEvents"] }) {
  const { t, numberLocale } = useDashboardText();
  const format = (value: number) => value.toLocaleString(numberLocale);

  return (
    <DashboardPanel title={t.topEvents} description={t.topEventsHint}>
      {events.length === 0 ? (
        <DashboardEmpty message={t.noChartData} />
      ) : (
        <ol className="-mx-2 divide-y divide-[#edf1f6]">
          {events.map((event, index) => {
            const offline = event.deliveryMode === "OFFLINE";
            const rate =
              offline && event.registrations > 0
                ? Math.min(100, Math.round((event.attendance / event.registrations) * 100))
                : null;
            return (
              <li
                key={event.id}
                className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-[#f6f9fd]"
              >
                <span
                  className={`grid h-7 w-7 place-items-center rounded-lg text-xs font-bold tabular-nums ${
                    index === 0 ? "bg-[#154a9b] text-white" : "bg-[#edf4fc] text-[#154a9b]"
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-semibold text-[#263b58]">{event.name}</p>
                    {!offline ? (
                      <span className="shrink-0 rounded-full bg-[#eef6f1] px-2 py-0.5 text-[10px] font-semibold text-[#2f855a]">
                        {t.online}
                      </span>
                    ) : null}
                  </div>
                  {rate !== null ? (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 max-w-48 flex-1 overflow-hidden rounded-full bg-[#edf2f8]">
                        <div
                          className="h-full rounded-full bg-[#2f855a]"
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[#6b7f9c] tabular-nums">
                        {format(event.attendance)} {t.ofLabel} {format(event.registrations)}{" "}
                        {t.registrationsLower}
                      </span>
                    </div>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#102a50] tabular-nums">
                    {format(event.attendance)}
                  </p>
                  <p className="text-[11px] text-[#8a9ab0]">{t.attendedLower}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </DashboardPanel>
  );
}
