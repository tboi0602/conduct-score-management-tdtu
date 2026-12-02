"use client";

import { Pencil, RotateCcw, Settings2 } from "lucide-react";

import { KpiOverview } from "@/components/admin/faculty-kpi/KpiOverview";
import { KpiTargetsModal } from "@/components/admin/faculty-kpi/KpiTargetsModal";
import { useKpiColumns } from "@/components/admin/faculty-kpi/useKpiColumns";
import { SemesterNotice } from "@/components/admin/score-gaps/SemesterNotice";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { IconButton } from "@/components/ui/IconButton";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useFacultyKpi } from "@/hooks/faculty-kpi/useFacultyKpi";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { facultyKpiMessages } from "@/i18n";
import type { FacultyKpiRow } from "@/types/faculty-kpi";

export function FacultyKpiManagement() {
  const { locale } = useLanguage();
  const t = facultyKpiMessages[locale];
  const { can } = useAdminAccess();
  const state = useFacultyKpi();
  const baseColumns = useKpiColumns();
  const data = state.kpi.data?.data;
  const canManage = can("faculty-kpi.manage");
  // Display only: the server rejects default changes from users limited to one faculty.
  const canManageDefault = canManage && can("event.manage-any-unit");

  const openEditor = (
    facultyId: string | null,
    name: string,
    targets: FacultyKpiRow["targets"],
  ) => {
    state.clearError();
    state.setEditing({ facultyId, name, targets });
  };

  const columns: ColumnDef<FacultyKpiRow>[] = [...baseColumns];
  if (canManage) {
    columns.push({
      key: "actions",
      title: t.actions,
      align: "right",
      sticky: "right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          <IconButton
            label={t.editTargets}
            tone="brand"
            className="!h-7 !w-7 !rounded-lg"
            onClick={() => openEditor(row.facultyId, row.facultyName, row.targets)}
          >
            <Pencil size={14} />
          </IconButton>
          {row.isOverride ? (
            <IconButton
              label={t.resetTargets}
              className="!h-7 !w-7 !rounded-lg"
              onClick={() => {
                state.clearError();
                state.setResetting(row);
              }}
            >
              <RotateCcw size={14} />
            </IconButton>
          ) : null}
        </div>
      ),
    });
  }

  return (
    <section aria-label={t.title} className="absolute inset-0 flex min-h-0 min-w-0 flex-col">
      {state.semesterIssue ? <SemesterNotice issue={state.semesterIssue} /> : null}
      {data ? <KpiOverview data={data} /> : null}
      <div className="min-h-0 flex-1">
        <SheetTable
          columns={columns}
          data={data?.faculties ?? []}
          rowKey={(row) => row.facultyId}
          isLoading={!state.semesterIssue && state.kpi.isPending}
          error={state.kpi.error ? extractServerErrorMessage(state.kpi.error, t.loadError) : null}
          onRetry={() => void state.kpi.refetch()}
          emptyTitle={t.noData}
          toolbar={
            <SheetToolbar
              filters={
                <CustomSelect
                  value={state.semesterId}
                  onChange={state.setSemesterId}
                  placeholder={t.semester}
                  options={state.semesterOptions}
                  className="w-48 shrink-0"
                />
              }
              actions={
                canManageDefault && data ? (
                  <Button
                    size="sm"
                    onClick={() => openEditor(null, t.editDefault, data.defaultTargets)}
                  >
                    <Settings2 size={14} />
                    {t.editDefault}
                  </Button>
                ) : null
              }
            />
          }
        />
      </div>
      {state.editing ? (
        <KpiTargetsModal
          editing={state.editing}
          pending={state.isSaving}
          error={state.saveError}
          onClose={() => state.setEditing(null)}
          onSave={(targets) => void state.save(targets)}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(state.resetting)}
        onClose={() => state.setResetting(null)}
        onConfirm={() => void state.confirmReset()}
        title={t.resetTargets}
        subject={state.resetting?.facultyName}
        description={t.resetDescription}
        pending={state.isSaving}
        error={state.resetting ? state.saveError : null}
      />
    </section>
  );
}
