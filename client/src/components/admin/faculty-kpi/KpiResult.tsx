"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { StatusTag } from "@/components/ui/StatusTag";
import { facultyKpiMessages } from "@/i18n";

export function KpiResult({ percent, met }: { percent: number; met: boolean | null }) {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  if (met === null) return <StatusTag>{t.notRated}</StatusTag>;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-bold tabular-nums">{percent}%</span>
      <StatusTag tone={met ? "success" : "danger"}>{met ? t.met : t.notMet}</StatusTag>
    </span>
  );
}
