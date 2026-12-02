"use client";

import { useId } from "react";
import { Award, CalendarDays, GraduationCap } from "lucide-react";

import { ConductScoreEntriesTable } from "@/components/conduct-scores/ConductScoreEntriesTable";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { currentConductScoreEntries } from "@/lib/conduct-score-report";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { conductScoreMessages, criteriaTitleMessages } from "@/i18n";
import type { ConductScoreDetail, ConductScoreRanking } from "@/types/conduct-score";

type ReportProps = {
  data: ConductScoreDetail;
  compactHeader?: boolean;
  blueHeader?: boolean;
  currentEventResultsOnly?: boolean;
};

const roman = (index: number) => {
  const values = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  return values[index] ?? String(index + 1);
};

export function rankingLabel(ranking: ConductScoreRanking | undefined, locale: "vi" | "en") {
  return conductScoreMessages[locale].rankings[ranking ?? "POOR"];
}

export function ConductScoreReport({
  data,
  compactHeader = false,
  blueHeader = false,
  currentEventResultsOnly = false,
}: ReportProps) {
  const { locale } = useLanguage();
  const { t: admin } = useAdminTranslations();
  const reportId = useId();
  const t = conductScoreMessages[locale];
  const { student, score, criteriaCatalog } = data;
  const totalByCriteria = new Map(
    score?.criteriaTotals.map((item) => [item.criteria.id, item.cappedScore]) ?? [],
  );

  return (
    <article className="overflow-hidden rounded-[24px] border border-[#d8e2ef] bg-white shadow-[0_18px_45px_-38px_rgba(21,74,155,.5)]">
      <header
        className={`grid gap-5 border-b ${blueHeader ? "border-[#103f85] bg-[#154a9b] text-white" : "border-[#dce6f2] bg-[#f7f9fc]"} ${compactHeader ? "p-5 md:grid-cols-[1fr_auto]" : "p-6 md:grid-cols-[1fr_auto] md:p-7"}`}
      >
        <div className="min-w-0">
          <div
            className={`flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] ${blueHeader ? "text-white/80" : "text-[#154a9b]"}`}
          >
            <GraduationCap size={17} />
            {t.myTitle}
          </div>
          <h1
            className={`mt-2 text-balance text-2xl font-bold tracking-[-.02em] md:text-3xl ${blueHeader ? "text-white" : "text-[#102a50]"}`}
          >
            {student.user.name}
          </h1>
          <p className={`mt-2 text-sm ${blueHeader ? "text-white/90" : "text-[#60728a]"}`}>
            <span
              className={`font-mono font-semibold ${blueHeader ? "text-white" : "text-[#25466f]"}`}
            >
              {student.studentCode}
            </span>
            <span className={`mx-2 ${blueHeader ? "text-white/50" : "text-[#b6c3d2]"}`}>•</span>
            {student.class?.name ?? "—"}
          </p>
          {score?.semester ? (
            <p
              className={`mt-2 flex items-center gap-2 text-xs font-medium ${blueHeader ? "text-white/80" : "text-[#718096]"}`}
            >
              <CalendarDays size={14} />
              {admin[score.semester.type]} · {score.semester.year}
            </p>
          ) : null}
        </div>
        <div
          className={`flex min-w-48 items-center gap-4 rounded-[18px] border px-5 py-4 ${blueHeader ? "border-white/30 bg-white/10" : "border-[#cddced] bg-white/90"}`}
        >
          <span
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] ${blueHeader ? "bg-white/15 text-white" : "bg-[#eaf2fc] text-[#154a9b]"}`}
          >
            <Award size={22} />
          </span>
          <div>
            <p
              className={`font-mono text-3xl font-black tabular-nums ${blueHeader ? "text-white" : "text-[#102a50]"}`}
            >
              {score?.totalScore ?? 0}
              <span
                className={`text-sm font-semibold ${blueHeader ? "text-white/80" : "text-[#718096]"}`}
              >
                /100
              </span>
            </p>
            <p
              className={`mt-0.5 text-sm font-bold ${blueHeader ? "text-white" : "text-[#154a9b]"}`}
            >
              {rankingLabel(score?.ranking, locale)}
            </p>
            <p
              className={`mt-1 text-xs font-semibold ${blueHeader ? "text-white/80" : "text-[#718096]"}`}
            >
              {score?.status === "FINAL" ? t.final : t.draft}
            </p>
          </div>
        </div>
      </header>

      <div className="space-y-7 p-4 pb-7 md:p-7 md:pb-9">
        {criteriaCatalog.map((criteria, criteriaIndex) => {
          const rawEntries =
            score?.entries.filter((entry) => entry.criteria?.id === criteria.id) ?? [];
          const entries = currentEventResultsOnly
            ? currentConductScoreEntries(rawEntries)
            : rawEntries;
          return (
            <section key={criteria.id} aria-labelledby={`${reportId}-criterion-${criteria.id}`}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2
                  id={`${reportId}-criterion-${criteria.id}`}
                  className="text-pretty text-base font-bold leading-6 text-[#087da5] md:text-lg"
                >
                  {roman(criteriaIndex)}.{" "}
                  {criteriaTitleMessages[criteria.id as keyof typeof criteriaTitleMessages]?.[
                    locale
                  ] ?? criteria.title}{" "}
                  <span className="whitespace-nowrap text-sm font-bold text-[#e55345]">
                    ({t.maximum} {criteria.maxPoints} {t.points.toLowerCase()})
                  </span>
                </h2>
                <span className="font-mono text-sm font-bold tabular-nums text-[#154a9b]">
                  {totalByCriteria.get(criteria.id) ?? 0}/{criteria.maxPoints}
                </span>
              </div>
              <ConductScoreEntriesTable entries={entries} />
            </section>
          );
        })}
      </div>
    </article>
  );
}
