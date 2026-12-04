"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { attendanceMessages } from "@/i18n/attendance-messages";

const TEMPLATE_FILE_NAME = "attendance-import-template.csv";

export function AttendanceImportTemplate({ passingScore }: { passingScore: number | null }) {
  const { locale } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const sampleScore = passingScore ?? 8;
  const rows = [
    [t.importTemplateStudentCode, t.importScore],
    ["52200001", String(sampleScore)],
    ["52200002", String(Math.max(0, sampleScore - 1))],
  ];

  function download() {
    // The BOM makes Excel read the Vietnamese header as UTF-8.
    const csv = `﻿${rows.map((row) => row.join(",")).join("\r\n")}\r\n`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = TEMPLATE_FILE_NAME;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#d9e3ee] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-[#263b58]">{t.importTemplateTitle}</p>
        <Button type="button" size="sm" variant="secondary" onClick={download}>
          <Download size={14} />
          {t.importTemplate}
        </Button>
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-[#d9e3ee] text-xs">
        {rows.map((row, index) => (
          <div
            key={row[0]}
            className={`grid grid-cols-2 border-b border-[#e2e8f0] last:border-b-0 ${index === 0 ? "bg-[#f7f9fc] font-bold text-[#263b58]" : "text-[#52647d]"}`}
          >
            {row.map((cell, cellIndex) => (
              <span key={cellIndex} className="px-3 py-2 first:border-r first:border-[#e2e8f0]">
                {cell}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs leading-5 text-[#718096]">{t.importTemplateHint}</p>
    </div>
  );
}
