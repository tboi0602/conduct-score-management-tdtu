"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { DashboardChartTooltip } from "@/components/admin/dashboard/DashboardChartTooltip";
import { DASHBOARD_COLORS } from "@/components/admin/dashboard/dashboardColors";

export type KpiChartPoint = {
  facultyId: string;
  code: string;
  actual: number | null;
  target: number;
};

function TargetMark({ cx, cy }: { cx?: number; cy?: number }) {
  if (cx === undefined || cy === undefined) return null;
  return <rect x={cx - 8} y={cy - 1.5} width={16} height={3} fill={DASHBOARD_COLORS.danger} />;
}

export function FacultyKpiChart({
  title,
  data,
  actualLabel,
  targetLabel,
  onSelect,
}: {
  title: string;
  data: KpiChartPoint[];
  actualLabel: string;
  targetLabel: string;
  onSelect?: (facultyId: string) => void;
}) {
  return (
    <div className="min-w-0">
      <h3 className="text-xs font-bold text-[#52647d]">{title}</h3>
      <div className="mt-2 h-72" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid stroke="#eef2f7" vertical={false} />
            {/* Every faculty keeps its label; they are slanted so long codes do not collide. */}
            <XAxis
              dataKey="code"
              fontSize={10}
              stroke="#8a9ab0"
              interval={0}
              angle={-55}
              textAnchor="end"
              height={64}
            />
            <YAxis domain={[0, 100]} fontSize={11} stroke="#8a9ab0" />
            <Tooltip content={<DashboardChartTooltip />} cursor={{ fill: "#f3f7fc" }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              dataKey="actual"
              name={actualLabel}
              fill={DASHBOARD_COLORS.brand}
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
              cursor={onSelect ? "pointer" : undefined}
              onClick={(_, index) => onSelect?.(data[index].facultyId)}
            />
            <Scatter
              dataKey="target"
              name={targetLabel}
              fill={DASHBOARD_COLORS.danger}
              shape={<TargetMark />}
              legendType="plainline"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
