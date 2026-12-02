"use client";

import { Pencil, Plus, RotateCw, Trash2 } from "lucide-react";
import { BulkActionBar } from "@/components/admin/BulkActionBar";
import { SemesterForm } from "@/components/admin/semesters/SemesterForm";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useSemesterManagement } from "@/hooks/semesters/useSemesterManagement";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { useDrawerUrl } from "@/hooks/ui/useDrawerUrl";
import { formatDate } from "@/lib/event-form";
import type { Semester } from "@/types/events";

const formId = "semester-form";

export function SemestersManagement() {
  const state = useSemesterManagement();
  const { t, locale, selection } = state;
  const semesterLabel = (semester: Semester) => `${t[semester.type]} · ${semester.year}`;
  const definitions: ColumnDef<Semester>[] = [
    { key: "year", title: t.year, width: 100, render: (semester) => semester.year },
    {
      key: "type",
      title: t.semesterType,
      width: 135,
      render: (semester) => t[semester.type],
    },
    ...(["startDate", "endDate"] as const).map((key) => ({
      key,
      title: t[key],
      width: 150,
      render: (semester: Semester) => semester[key].slice(0, 10),
    })),
    {
      key: "linkedData",
      title: t.linkedData,
      minWidth: 220,
      render: (semester) => (
        <>
          {semester._count?.events ?? 0} {t.events.toLowerCase()} ·{" "}
          {semester._count?.conductScores ?? 0} {t.trainingPointRecords}
        </>
      ),
    },
    {
      key: "createdAt",
      title: t.createdAt,
      width: 160,
      render: (semester) => (semester.createdAt ? formatDate(semester.createdAt, locale) : "—"),
    },
  ];

  if (state.canEdit || state.canDelete) {
    definitions.push({
      key: "actions",
      title: t.actions,
      width: 96,
      align: "right",
      sticky: "right",
      render: (semester) => (
        <div className="flex justify-end gap-1">
          {state.canEdit ? (
            <IconButton
              label={t.edit}
              tone="brand"
              className="!h-7 !w-7 !rounded-lg"
              onClick={(event) => {
                event.stopPropagation();
                state.openEdit(semester);
              }}
            >
              <Pencil size={14} />
            </IconButton>
          ) : null}
          {state.canDelete ? (
            <IconButton
              label={t.delete}
              tone="danger"
              className="!h-7 !w-7 !rounded-lg"
              onClick={(event) => {
                event.stopPropagation();
                state.openDelete(semester);
              }}
            >
              <Trash2 size={14} />
            </IconButton>
          ) : null}
        </div>
      ),
    });
  }
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    definitions,
    "sheet.columns.semesters",
  );

  useDrawerUrl({
    items: state.items,
    isLoading: state.isLoading,
    isOpen: state.isModalOpen,
    editingId: state.editing?.id,
    canCreate: state.canCreate,
    canEdit: state.canEdit,
    openCreate: state.openCreate,
    openEdit: state.openEdit,
  });

  return (
    <section
      aria-label={t.semesterTitle}
      className="relative flex h-full w-full min-w-0 overflow-hidden"
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(semester) => semester.id}
          isLoading={state.isLoading || state.isFetching}
          error={state.listError}
          onRetry={() => void state.reload()}
          pagination={state.pagination}
          onPageChange={state.setPage}
          onRowClick={state.canEdit ? state.openEdit : undefined}
          activeRowId={state.isModalOpen ? state.editing?.id : null}
          rowSelection={
            state.canDelete
              ? {
                  selectedIds: selection.selectedSet,
                  isAllSelected: selection.allSelected,
                  onToggleRow: (id) => {
                    if (!state.isFetching) selection.toggle(id);
                  },
                  onToggleAll: () => {
                    if (!state.isFetching) selection.toggleAll();
                  },
                  selectAllLabel: t.selectAllPage,
                  selectRowLabel: (id) => {
                    const semester = state.items.find((item) => item.id === id);
                    return semester ? `${t.selectRow} · ${semesterLabel(semester)}` : t.selectRow;
                  },
                }
              : undefined
          }
          toolbar={
            <>
              <SheetToolbar
                columns={allColumns}
                hiddenColumnKeys={hiddenKeys}
                onToggleColumn={toggleColumn}
                actions={
                  <>
                    <IconButton
                      label={t.refreshData}
                      onClick={() => void state.reload()}
                      disabled={state.isFetching}
                    >
                      <RotateCw size={14} />
                    </IconButton>
                    {state.canCreate ? (
                      <Button size="sm" onClick={state.openCreate}>
                        <Plus size={14} />
                        {t.addSemester}
                      </Button>
                    ) : null}
                  </>
                }
              />
              {state.canDelete ? (
                <BulkActionBar count={selection.selectedIds.length} onClear={selection.clear}>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={state.openBulkDelete}
                    disabled={state.isFetching}
                  >
                    <Trash2 size={14} />
                    {t.deleteSelected}
                  </Button>
                </BulkActionBar>
              ) : null}
            </>
          }
        />
      </div>
      <OpsDetailDrawer
        open={state.isModalOpen}
        onClose={state.closeModal}
        title={state.editing ? t.editSemester : t.addSemester}
        storageKey="ops.drawer.width.semesters"
        fullWidthOnMobile
        footer={
          <>
            <Button variant="secondary" disabled={state.isSaving} onClick={state.closeModal}>
              {t.cancel}
            </Button>
            <Button type="submit" form={formId} loading={state.isSaving}>
              {t.save}
            </Button>
          </>
        }
      >
        {state.isModalOpen ? (
          <SemesterForm
            key={state.editing?.id ?? "new"}
            id={formId}
            semester={state.editing}
            saving={state.isSaving}
            error={state.actionError}
            onSubmit={state.submit}
          />
        ) : null}
      </OpsDetailDrawer>
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={state.closeDelete}
        onConfirm={() => void state.confirmDelete()}
        title={t.confirmDeleteSemester}
        subject={state.deleting ? semesterLabel(state.deleting) : ""}
        description={t.semesterDeleteWarning}
        pending={state.isDeleting}
        error={state.deleting ? state.actionError : null}
      />
      <ConfirmDialog
        open={state.bulkIds.length > 0}
        onClose={state.closeBulkDelete}
        onConfirm={() => void state.confirmBulkDelete()}
        title={t.confirmDeleteSelected}
        subject={t.selectedCount.replace("{count}", String(state.bulkIds.length))}
        description={t.confirmDeleteSelectedDescription}
        pending={state.bulkPending}
        confirmLabel={t.deleteSelected}
        error={state.bulkError}
      />
    </section>
  );
}
