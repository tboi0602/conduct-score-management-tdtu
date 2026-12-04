"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardChartTooltip } from "@/components/admin/dashboard/DashboardChartTooltip";
import { DashboardEmpty, DashboardPanel } from "@/components/admin/dashboard/DashboardPanel";
import { DASHBOARD_COLORS } from "@/components/admin/dashboard/dashboardColors";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";
import type { DashboardSummary } from "@/types/attendance";

const axisProps = {
  stroke: "#8a9ab0",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#52647d]">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export function DashboardTrendChart({ trend }: { trend: DashboardSummary["trend"] }) {
  const { t } = useDashboardText();
  const hasData = trend.some((item) => item.registrations > 0 || item.attendance > 0);
  return (
    <DashboardPanel
      title={t.trendTitle}
      description={t.trendHint}
      className="xl:col-span-2"
      action={
        <div className="hidden shrink-0 items-center gap-4 sm:flex">
          <LegendDot color={DASHBOARD_COLORS.brand} label={t.registrationsShort} />
          <LegendDot color={DASHBOARD_COLORS.success} label={t.attendedShort} />
        </div>
      }
    >
      {hasData ? (
        <div className="h-64" aria-label={t.trendTitle}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="label" {...axisProps} dy={6} />
              <YAxis {...axisProps} allowDecimals={false} />
              <Tooltip
                content={<DashboardChartTooltip />}
                cursor={{ stroke: "#c3d4e9", strokeDasharray: "4 4" }}
              />
              <Area
                type="monotone"
                dataKey="registrations"
                name={t.registrationsShort}
                stroke={DASHBOARD_COLORS.brand}
                strokeWidth={2.5}
                fill={DASHBOARD_COLORS.brand}
                fillOpacity={0.08}
                activeDot={{ r: 4 }}
              />
              <Area
                type="monotone"
                dataKey="attendance"
                name={t.attendedShort}
                stroke={DASHBOARD_COLORS.success}
                strokeWidth={2.5}
                fill={DASHBOARD_COLORS.success}
                fillOpacity={0.06}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-64">
          <DashboardEmpty message={t.noChartData} />
        </div>
      )}
    </DashboardPanel>
  );
}

export function DashboardRankingChart({ rankings }: { rankings: DashboardSummary["rankings"] }) {
  const { t } = useDashboardText();
  const hasData = rankings.some((item) => item.value > 0);
  return (
    <DashboardPanel title={t.classificationTitle}>
      {hasData ? (
        <div className="h-full min-h-60" aria-label={t.classificationTitle}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rankings} margin={{ top: 18, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid stroke="#eef2f7" vertical={false} />
              <XAxis dataKey="name" {...axisProps} interval={0} dy={6} />
              <YAxis {...axisProps} allowDecimals={false} />
              <Tooltip content={<DashboardChartTooltip />} cursor={{ fill: "#f3f7fc" }} />
              <Bar
                dataKey="value"
                name={t.studentsLower}
                fill={DASHBOARD_COLORS.brand}
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              >
                <LabelList dataKey="value" position="top" fill="#40546f" fontSize={11} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-60">
          <DashboardEmpty message={t.noChartData} />
        </div>
      )}
    </DashboardPanel>
  );
}
