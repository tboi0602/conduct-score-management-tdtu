"use client";

import { Check } from "lucide-react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Modal } from "@/components/ui/Modal";
import { SheetTable } from "@/components/ui/SheetTable";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { scoreGapMessages } from "@/i18n";
import type { ScoreGapGroup, ScoreGapGroupStudent } from "@/types/score-gap";

export function GroupStudentsModal({
  group,
  onClose,
}: {
  group: ScoreGapGroup | null;
  onClose: () => void;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const columns: ColumnDef<ScoreGapGroupStudent>[] = [
    { key: "code", title: t.studentCode, render: (row) => row.studentCode },
    { key: "name", title: t.student, render: (row) => row.name },
    { key: "email", title: t.email, render: (row) => row.email },
    {
      key: "registered",
      title: t.registered,
      render: (row) => (row.registered ? <Check size={16} aria-label={t.registered} /> : "—"),
    },
    { key: "missing", title: t.totalMissing, align: "center", render: (row) => row.missing },
  ];
  return (
    <Modal open={Boolean(group)} onClose={onClose} title={t.groupListTitle} size="xl">
      <SheetTable
        columns={columns}
        data={group?.students ?? []}
        rowKey={(row) => row.studentId}
        autoHeight
      />
    </Modal>
  );
}
