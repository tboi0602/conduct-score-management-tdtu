"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { DashboardChartTooltip } from "@/components/admin/dashboard/DashboardChartTooltip";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { scoreGapMessages } from "@/i18n";
import type { CriterionDemand } from "@/types/score-gap";

/** One hue, light to dark: the three bands are ordered by how many points are missing. */
const BAND_COLORS = { low: "#6da0dc", medium: "#2f6bb5", high: "#0f3a73" };
const BANDS = ["low", "medium", "high"] as const;
const MAX_TICK_LENGTH = 28;

const shorten = (value: string) =>
  value.length > MAX_TICK_LENGTH ? `${value.slice(0, MAX_TICK_LENGTH)}…` : value;

export function DemandDistributionChart({
  rows,
  titleFor,
}: {
  rows: CriterionDemand[];
  titleFor: (id: string, fallback: string) => string;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const data = rows.map((row) => ({
    name: titleFor(row.criteriaId, row.title),
    ...row.distribution,
  }));

  return (
    <div
      className="px-3 pb-3"
      style={{ height: Math.max(220, data.length * 44 + 60) }}
      aria-label={t.chartTitle}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#eef2f7" horizontal={false} />
          <XAxis type="number" allowDecimals={false} fontSize={11} stroke="#8a9ab0" />
          <YAxis
            type="category"
            dataKey="name"
            width={190}
            fontSize={11}
            stroke="#8a9ab0"
            tickFormatter={shorten}
          />
          <Tooltip content={<DashboardChartTooltip />} cursor={{ fill: "#f3f7fc" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {BANDS.map((band) => (
            <Bar
              key={band}
              dataKey={band}
              name={t[band]}
              stackId="gap"
              fill={BAND_COLORS[band]}
              stroke="#ffffff"
              strokeWidth={2}
              maxBarSize={22}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
