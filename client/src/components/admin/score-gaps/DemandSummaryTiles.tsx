"use client";

import { CalendarPlus, UserX, Users, type LucideIcon } from "lucide-react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapDemand } from "@/types/score-gap";

function Tile({
  icon: Icon,
  label,
  value,
  suffix,
  alert,
  actionLabel,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  suffix: string;
  alert: boolean;
  actionLabel?: string;
  onClick?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#dce4ef] bg-white p-4">
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${alert ? "bg-red-50 text-[#b72e3f]" : "bg-[#eef4fc] text-[#154a9b]"}`}
      >
        <Icon size={20} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#66758a]">{label}</p>
        <p className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-bold text-[#102a50]">{value}</span>
          <span className="text-xs text-[#66758a]">{suffix}</span>
        </p>
      </div>
      {onClick ? (
        <Button size="sm" variant="ghost" className="ml-auto shrink-0" onClick={onClick}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

/** What still has to be planned: students short of points, criteria and students not covered. */
export function DemandSummaryTiles({
  data,
  onViewStudents,
}: {
  data: ScoreGapDemand;
  onViewStudents: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const needed = data.criteria.filter((item) => item.studentsMissing > 0);
  const short = needed.filter((item) => item.shortStudents > 0);

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Tile
        icon={Users}
        label={t.studentsWithGap}
        value={data.studentsWithGap}
        suffix={t.ofStudents.replace("{total}", String(data.totalStudents))}
        alert={false}
        actionLabel={t.viewStudents}
        onClick={onViewStudents}
      />
      <Tile
        icon={CalendarPlus}
        label={t.criteriaShort}
        value={short.length}
        suffix={t.ofCriteria.replace("{total}", String(needed.length))}
        alert={short.length > 0}
      />
      <Tile
        icon={UserX}
        label={t.studentsShort}
        value={data.studentsShort}
        suffix={t.ofStudents.replace("{total}", String(data.studentsWithGap))}
        alert={data.studentsShort > 0}
      />
    </div>
  );
}
