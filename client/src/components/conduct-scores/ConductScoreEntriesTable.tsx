"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { SheetTable } from "@/components/ui/SheetTable";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import type { ConductScoreEntry } from "@/lib/conduct-score-report";
import { formatDate } from "@/lib/event-form";

export function ConductScoreEntriesTable({
  entries,
  dense = false,
  fitOnMobile = false,
}: {
  entries: ConductScoreEntry[];
  dense?: boolean;
  fitOnMobile?: boolean;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const hasDeduction = entries.some(
    (entry) => entry.source !== "DEFAULT_CRITERION" && entry.points < 0,
  );
  function resultLabel(entry: ConductScoreEntry) {
    if (entry.source === "DEFAULT_CRITERION") return hasDeduction ? t.defaultScore : t.noViolation;
    if (entry.result === "ATTENDED") return t.achieved;
    if (entry.result === "NO_VIOLATION") return t.noViolation;
    if (entry.result === "DEFAULT_SCORE") return t.defaultScore;
    if (entry.result === "REVERSED") return t.reversed;
    if (entry.result === "IMPORTED") return t.imported;
    if (entry.result !== "RECORDED" && entry.result !== "ADJUSTED") return entry.result;
    if (entry.source === "EVENT") return t.achieved;
    if (entry.source === "REVERSAL") return t.reversed;
    if (entry.source === "LEGACY_IMPORT") return t.imported;
    return t.adjusted;
  }
  const definitions: ColumnDef<ConductScoreEntry>[] = [
    {
      key: "activity",
      title: t.activity,
      minWidth: dense ? 180 : fitOnMobile ? 140 : 240,
      render: (entry) => (
        <div className="whitespace-normal break-words">
          <p className="font-medium">
            {entry.event?.name ?? entry.reason ?? t.sources[entry.source]}
          </p>
          <p className="mt-1 text-xs text-[#718096]">
            {formatDate(entry.createdAt, locale)}
            {entry.event && entry.reason ? ` · ${entry.reason}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "result",
      title: t.result,
      minWidth: dense ? 110 : fitOnMobile ? 90 : 140,
      render: (entry) => (
        <span className="whitespace-normal break-words">{resultLabel(entry)}</span>
      ),
    },
    {
      key: "points",
      title: t.point,
      width: dense || fitOnMobile ? 60 : 90,
      align: "center",
      render: (entry) => (
        <span
          className={`font-mono font-bold tabular-nums ${entry.points < 0 ? "text-[#c53a4b]" : "text-[#154a9b]"}`}
        >
          {entry.points > 0 ? "+" : ""}
          {entry.points}
        </span>
      ),
    },
  ];
  const { visibleColumns } = useColumns(definitions);
  if (!entries.length)
    return (
      <p
        className={`border border-[#cfdaea] text-center text-[#718096] ${dense ? "rounded-lg px-3 py-2 text-xs" : "rounded-xl px-4 py-5 text-sm"}`}
      >
        {t.noActivities}
      </p>
    );
  return (
    <div
      className={`overflow-hidden border border-[#cfdaea] ${dense ? "rounded-lg [&_td]:!py-1.5 [&_td]:!text-xs [&_th]:!py-1.5" : "rounded-xl"}`}
    >
      <SheetTable
        columns={visibleColumns}
        data={entries}
        rowKey={(entry) => entry.id}
        ordinalLabel={t.ordinal}
        autoHeight
        fitOnMobile={fitOnMobile}
      />
    </div>
  );
}
