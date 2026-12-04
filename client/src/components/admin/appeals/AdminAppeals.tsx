"use client";

import { CheckCircle2, Eye, XCircle } from "lucide-react";
import { useMemo } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { Textarea } from "@/components/ui/Textarea";
import { useAdminAppeals } from "@/hooks/appeals/useAdminAppeals";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { appealFailureMessages } from "@/i18n";
import { appealMessages } from "@/i18n/appeal-messages";
import type { AppealStatus, AttendanceAppeal } from "@/types/appeal";

const tones: Record<AppealStatus, string> = {
  PENDING: "bg-amber-50 text-amber-800",
  APPROVED: "bg-emerald-50 text-emerald-800",
  REJECTED: "bg-red-50 text-red-700",
};

export function AdminAppeals() {
  const { locale } = useLanguage();
  const t = appealMessages[locale];
  const access = useAdminAccess();
  const canManage = access.can("appeal.manage");

  const {
    error,
    list,
    note,
    openEvidence,
    handleReview,
    isReviewing,
    search,
    selected,
    setNote,
    setSearch,
    setSelected,
    setStatus,
    status,
  } = useAdminAppeals();

  const statusOptions = useMemo(
    () => [
      { value: "", label: t.allStatuses },
      { value: "PENDING", label: t.statusLabels.PENDING },
      { value: "APPROVED", label: t.statusLabels.APPROVED },
      { value: "REJECTED", label: t.statusLabels.REJECTED },
    ],
    [t],
  );

  const columnDefs = useMemo<ColumnDef<AttendanceAppeal>[]>(
    () => [
      {
        key: "student",
        title: t.columns.student,
        minWidth: 200,
        render: (item) => (
          <div>
            <strong className="block text-[#263b58]">{item.student.user.name}</strong>
            <span className="text-xs text-[#718096]">{item.student.studentCode}</span>
          </div>
        ),
      },
      {
        key: "event",
        title: t.columns.event,
        minWidth: 220,
        render: (item) => <span className="text-[#40546f]">{item.event.name}</span>,
      },
      {
        key: "attempt",
        title: t.columns.attempt,
        width: 90,
        align: "center",
        render: (item) => `${item.attemptNumber}/3`,
      },
      {
        key: "status",
        title: t.columns.status,
        width: 140,
        filter: {
          value: status,
          options: statusOptions,
          onChange: (value) => setStatus(value as AppealStatus | ""),
        },
        render: (item) => (
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[item.status]}`}
          >
            {t.statusLabels[item.status]}
          </span>
        ),
      },
      {
        key: "actions",
        title: t.columns.actions,
        width: 90,
        align: "right",
        sticky: "right",
        render: (item) => (
          <div className="flex justify-end">
            <IconButton label={t.view} onClick={() => setSelected(item)}>
              <Eye size={15} />
            </IconButton>
          </div>
        ),
      },
    ],
    [status, statusOptions, setSelected, setStatus, t],
  );

  const { allColumns, visibleColumns, hiddenKeys, toggleColumn } = useColumns(
    columnDefs,
    "sheet.columns.appeals",
  );

  return (
    <div className="flex h-full flex-col">
      <SheetTable
        columns={visibleColumns}
        data={list.data?.data ?? []}
        rowKey={(item) => item.id}
        isLoading={list.isPending}
        onRowClick={(item) => setSelected(item)}
        activeRowId={selected?.id}
        emptyTitle={t.emptyTitle}
        emptyDescription={t.emptyDescription}
        toolbar={
          <SheetToolbar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder={t.searchPlaceholder}
            columns={allColumns}
            hiddenColumnKeys={hiddenKeys}
            onToggleColumn={toggleColumn}
            activeFilters={
              status
                ? [
                    {
                      key: "status",
                      label: `${t.statusFilterLabel}: ${t.statusLabels[status]}`,
                    },
                  ]
                : []
            }
            onClearFilters={() => {
              setStatus("");
              setSearch("");
            }}
          />
        }
      />

      <OpsDetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t.detailTitle}
        subtitle={selected ? `${selected.student.user.name} · ${selected.student.studentCode}` : ""}
        footer={
          selected && selected.status === "PENDING" && canManage ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={isReviewing}
                onClick={() => void handleReview("REJECTED")}
              >
                <XCircle size={15} />
                {t.reject}
              </Button>
              <Button
                type="button"
                disabled={isReviewing}
                onClick={() => void handleReview("APPROVED")}
              >
                <CheckCircle2 size={15} />
                {t.approve}
              </Button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4 text-sm text-[#40546f]">
            <div className="grid gap-3 rounded-xl bg-[#f7f9fc] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-[#718096]">{t.studentLabel}</p>
                <p className="mt-1 font-semibold text-[#102a50]">{selected.student.user.name}</p>
                <p className="text-xs">{selected.student.studentCode}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#718096]">{t.eventLabel}</p>
                <p className="mt-1 font-semibold text-[#102a50]">{selected.event.name}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#718096]">{t.attemptLabel}</p>
                <p className="mt-1">{selected.attemptNumber}/3</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-[#718096]">{t.columns.status}</p>
                <span
                  className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[selected.status]}`}
                >
                  {t.statusLabels[selected.status]}
                </span>
              </div>
            </div>

            {selected.failureCategory ? (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <strong>{t.deviceFailure}</strong>{" "}
                {appealFailureMessages[selected.failureCategory]?.[locale] ??
                  selected.failureCategory}
              </p>
            ) : null}

            <p className="rounded-xl border border-[#e3eaf2] p-4">{selected.explanation}</p>

            {selected.evidenceName ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void openEvidence(selected.id)}
              >
                <Eye size={15} />
                {t.openEvidence}
              </Button>
            ) : null}

            {selected.status === "PENDING" && canManage ? (
              <div className="space-y-2 border-t border-[#e3eaf2] pt-4">
                <Textarea
                  rows={3}
                  maxLength={1000}
                  label={t.noteLabel}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  error={error}
                />
              </div>
            ) : selected.reviewNote ? (
              <div className="space-y-1 border-t border-[#e3eaf2] pt-4">
                <p className="text-xs font-bold uppercase text-[#718096]">{t.noteLabel}</p>
                <p className="rounded-xl bg-[#f7f9fc] p-3 text-sm text-[#263b58]">
                  {selected.reviewNote}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </OpsDetailDrawer>
    </div>
  );
}
