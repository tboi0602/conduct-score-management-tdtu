"use client";

import { Eye, ListPlus, LockKeyhole, RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { BulkAdjustmentAction } from "@/components/admin/conduct-scores/BulkAdjustmentAction";
import { ConductScoreFilters } from "@/components/admin/conduct-scores/ConductScoreFilters";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { StatusTag } from "@/components/ui/StatusTag";
import { useConductScoresManagement } from "@/hooks/conduct-score/useConductScoresManagement";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import type { ConductScoreListItem } from "@/types/conduct-score";

export function ConductScoresManagement() {
  const state = useConductScoresManagement();
  const { t, filters, selection, finalization } = state;
  const { t: admin } = useAdminTranslations();
  const router = useRouter();
  const openDetail = (item: ConductScoreListItem) => {
    router.push(
      `/admin/conduct-scores/${item.student.id}?semesterId=${encodeURIComponent(filters.semesterId)}`,
    );
  };
  const definitions: ColumnDef<ConductScoreListItem>[] = [
    {
      key: "student",
      title: t.student,
      minWidth: 220,
      render: ({ student }) => (
        <div className="whitespace-normal break-words">
          <p className="font-semibold">{student.user.name}</p>
          <p className="text-xs text-[#718096]">{student.user.email}</p>
        </div>
      ),
    },
    {
      key: "studentCode",
      title: t.studentCode,
      width: 120,
      render: ({ student }) => student.studentCode,
    },
    {
      key: "major",
      title: t.major,
      minWidth: 180,
      render: ({ student }) => (
        <span className="block max-w-64 whitespace-normal break-words">{student.major ?? "—"}</span>
      ),
    },
    {
      key: "class",
      title: t.class,
      minWidth: 130,
      render: ({ student }) => student.class?.name ?? "—",
    },
    {
      key: "score",
      title: t.score,
      width: 100,
      align: "center",
      render: ({ score }) => (
        <span className="font-bold text-[#154a9b]">{score?.totalScore ?? 0}</span>
      ),
    },
    {
      key: "ranking",
      title: t.ranking,
      width: 130,
      render: ({ score }) => (score ? t.rankings[score.ranking] : "—"),
    },
    {
      key: "status",
      title: t.status,
      width: 120,
      render: ({ score }) => (
        <StatusTag tone={score?.status === "FINAL" ? "success" : "warning"}>
          {score?.status === "FINAL" ? t.final : t.draft}
        </StatusTag>
      ),
    },
    {
      key: "actions",
      title: t.actions,
      width: 80,
      align: "right",
      sticky: "right",
      render: (item) => (
        <IconButton
          label={`${t.view} · ${item.student.user.name}`}
          tone="brand"
          className="!h-7 !w-7 !rounded-lg"
          onClick={(event) => {
            event.stopPropagation();
            openDetail(item);
          }}
        >
          <Eye size={14} />
        </IconButton>
      ),
    },
  ];
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    definitions,
    "sheet.columns.conductScores",
  );
  const activeFilters = [
    ...(filters.status
      ? [{ key: "status", label: filters.status === "FINAL" ? t.final : t.draft }]
      : []),
    ...(filters.ranking ? [{ key: "ranking", label: t.rankings[filters.ranking] }] : []),
    ...(state.canFilterAllFaculties && filters.facultyId
      ? [
          {
            key: "faculty",
            label: state.faculties.find((item) => item.id === filters.facultyId)?.name ?? t.faculty,
          },
        ]
      : []),
    ...(filters.majorId
      ? [
          {
            key: "major",
            label: state.majors.find((item) => item.id === filters.majorId)?.name ?? t.major,
          },
        ]
      : []),
    ...(filters.classId
      ? [
          {
            key: "class",
            label: state.classes.find((item) => item.id === filters.classId)?.name ?? t.class,
          },
        ]
      : []),
  ];
  const blocked = !state.ready || state.isFetching || Boolean(state.listError);
  const adjustmentSemester = state.semesters.data?.data.find(
    (semester) => semester.id === state.adjustment.activeSemesterId,
  );
  return (
    <section aria-label={t.title} className="relative flex h-full w-full min-w-0 overflow-hidden">
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(item) => item.student.id}
          isLoading={state.isLoading || state.isFetching}
          error={state.listError}
          onRetry={() => void state.reload()}
          emptyTitle={
            state.semesters.data?.data.length === 0
              ? t.noSemesters
              : !filters.semesterId
                ? t.selectSemester
                : t.noData
          }
          pagination={state.ready ? state.pagination : undefined}
          onPageChange={state.setPage}
          onRowClick={openDetail}
          rowSelection={
            state.canFinalize
              ? {
                  selectedIds: selection.selectedSet,
                  isAllSelected: selection.allSelected,
                  onToggleRow: (id) => {
                    if (!blocked) selection.toggle(id);
                  },
                  onToggleAll: () => {
                    if (!blocked) selection.toggleAll();
                  },
                  selectAllLabel: t.selectAll,
                  selectRowLabel: (id) =>
                    `${t.selectStudent} · ${state.items.find((item) => item.student.id === id)?.student.user.name ?? id}`,
                  isRowSelectable: (id) => !blocked && state.selectableIds.includes(id),
                }
              : undefined
          }
          toolbar={
            <>
              <SheetToolbar
                search={state.search}
                onSearchChange={state.setSearch}
                searchPlaceholder={t.search}
                compactSearch
                collapsibleFiltersOnMobile
                filters={<ConductScoreFilters state={state} />}
                activeFilters={activeFilters}
                onClearFilters={state.clearFilters}
                columns={allColumns}
                hiddenColumnKeys={hiddenKeys}
                onToggleColumn={toggleColumn}
                actions={
                  <>
                    <IconButton
                      label={admin.refreshData}
                      disabled={state.isFetching}
                      onClick={() => void state.reload()}
                    >
                      <RotateCw size={14} />
                    </IconButton>
                    {state.canAdjust ? (
                      <Button size="sm" disabled={!state.ready} onClick={state.adjustment.openForm}>
                        <ListPlus size={14} />
                        {t.bulkAdjustment}
                      </Button>
                    ) : null}
                  </>
                }
              />
              {state.search.trim().length > 0 && state.search.trim().length < 3 ? (
                <p className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]">{admin.searchHint}</p>
              ) : null}
              {state.canFinalize ? (
                <div className="flex flex-wrap items-center gap-2 border-b border-[#e2e8f0] bg-white px-3 py-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={blocked || !selection.selectedIds.length || finalization.isLoading}
                    onClick={() => finalization.open(filters, selection.selectedIds)}
                  >
                    <LockKeyhole size={14} />
                    {t.finalizeSelected}
                    {selection.selectedIds.length ? ` (${selection.selectedIds.length})` : ""}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={
                      blocked ||
                      !state.pagination.total ||
                      filters.status === "FINAL" ||
                      finalization.isLoading
                    }
                    onClick={() => finalization.open(filters)}
                  >
                    <LockKeyhole size={14} />
                    {t.finalizeFiltered}
                  </Button>
                </div>
              ) : null}
            </>
          }
        />
      </div>
      {state.canAdjust ? (
        <BulkAdjustmentAction
          state={state.adjustment}
          semesterLabel={
            adjustmentSemester
              ? `${admin[adjustmentSemester.type]} · ${adjustmentSemester.year}`
              : "—"
          }
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(finalization.target)}
        onClose={finalization.close}
        onConfirm={() => void finalization.confirm()}
        title={finalization.target?.mode === "selected" ? t.finalizeSelected : t.finalizeFiltered}
        subject={
          finalization.target?.mode === "selected"
            ? t.confirmFinalizeSelected
            : t.confirmFinalizeFiltered
        }
        confirmLabel={t.finalize}
        pending={finalization.isLoading}
        error={finalization.error}
      />
    </section>
  );
}
