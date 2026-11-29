"use client";

import type { LucideIcon } from "lucide-react";
import { Award, CircleAlert, ClipboardCheck, Users } from "lucide-react";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";
import type { DashboardSummary } from "@/types/attendance";

type Tone = "brand" | "danger";

interface Kpi {
  key: string;
  label: string;
  value: string;
  suffix?: string;
  icon: LucideIcon;
  hint?: string;
  progress?: number;
  tone?: Tone;
}

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));

function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = kpi.icon;
  const danger = kpi.tone === "danger";
  const highlighted = danger && kpi.value !== "0";
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-[#dde6f0] bg-white p-3.5 shadow-[0_12px_32px_-28px_rgba(16,42,80,.45)] transition hover:border-[#c3d4e9]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[#52647d]">{kpi.label}</p>
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
            danger ? "bg-[#fff1f2] text-[#b42332]" : "bg-[#edf4fc] text-[#154a9b]"
          }`}
        >
          <Icon size={16} />
        </span>
      </div>
      <p
        className={`mt-2 text-2xl font-bold leading-none tracking-tight tabular-nums sm:text-[28px] ${
          highlighted ? "text-[#b42332]" : "text-[#102a50]"
        }`}
      >
        {kpi.value}
        {kpi.suffix ? (
          <span className="ml-1 text-sm font-semibold text-[#8a9ab0]">{kpi.suffix}</span>
        ) : null}
      </p>
      {kpi.progress !== undefined ? (
        <div className="mt-auto pt-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-[#edf2f8]">
            <div
              className="h-full rounded-full bg-[#154a9b]"
              style={{ width: `${clampPercent(kpi.progress)}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="mt-auto pt-3 text-xs text-[#6b7f9c]">{kpi.hint}</p>
      )}
    </article>
  );
}

export function DashboardKpis({ data }: { data: DashboardSummary }) {
  const { t, numberLocale } = useDashboardText();
  const format = (value: number) => value.toLocaleString(numberLocale);
  const isGlobal = data.scope === "GLOBAL";
  const totalScores = data.totals.finalScores + data.totals.draftScores;

  const kpis: Kpi[] = [
    {
      key: "students",
      label: t.students,
      value: format(data.totals.students),
      icon: Users,
      hint: `${format(isGlobal ? data.totals.faculties : data.totals.classes)} ${(isGlobal
        ? t.faculties
        : t.classes
      ).toLowerCase()}`,
    },
    {
      key: "average-score",
      label: t.averageScore,
      value: format(data.totals.averageScore),
      suffix: t.scoreScale,
      icon: Award,
      progress: data.totals.averageScore,
    },
    {
      key: "at-risk",
      label: t.studentsBelow50,
      value: format(data.totals.atRisk),
      icon: CircleAlert,
      hint: t.atRiskHint,
      tone: "danger",
    },
    {
      key: "finalized",
      label: t.finalizedScores,
      value: format(data.totals.finalScores),
      suffix: `/ ${format(totalScores)}`,
      icon: ClipboardCheck,
      progress: totalScores ? (data.totals.finalScores / totalScores) * 100 : 0,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {kpis.map((kpi) => (
        <KpiCard key={kpi.key} kpi={kpi} />
      ))}
    </div>
  );
}
