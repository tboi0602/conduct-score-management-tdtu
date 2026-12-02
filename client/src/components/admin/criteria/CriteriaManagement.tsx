"use client";

import { Pencil, Plus, RotateCw, Trash2 } from "lucide-react";
import { CriteriaFilters } from "@/components/admin/criteria/CriteriaFilters";
import { CriteriaForm } from "@/components/admin/criteria/CriteriaForm";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useCriteriaManagement } from "@/hooks/criteria/useCriteriaManagement";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { criteriaTitleMessages } from "@/i18n";
import { formatDate } from "@/lib/event-form";
import type { Criteria } from "@/types/events";

export function CriteriaManagement() {
  const state = useCriteriaManagement();
  const { t, locale } = state;
  const { can } = useAdminAccess();
  const canEdit = can("criteria.update");
  const canDelete = can("criteria.delete");
  const titleFor = (criterion: Criteria) =>
    criteriaTitleMessages[criterion.id as keyof typeof criteriaTitleMessages]?.[locale] ??
    criterion.title;
  const definitions: ColumnDef<Criteria>[] = [
    {
      key: "title",
      title: t.criteriaName,
      minWidth: 230,
      render: (criterion) => (
        <span className="block max-w-96 whitespace-normal break-words font-semibold text-[#102a50]">
          {titleFor(criterion)}
        </span>
      ),
    },
    {
      key: "maxPoints",
      title: t.maxPoints,
      width: 125,
      align: "center",
      render: (criterion) => criterion.maxPoints,
    },
    {
      key: "defaultPoints",
      title: t.defaultPoints,
      width: 125,
      align: "center",
      render: (criterion) => criterion.defaultPoints,
    },
    {
      key: "createdAt",
      title: t.createdAt,
      width: 156,
      render: (criterion) => formatDate(criterion.createdAt, locale),
    },
    {
      key: "updatedAt",
      title: t.updatedAt,
      width: 156,
      render: (criterion) => formatDate(criterion.updatedAt, locale),
    },
  ];
  if (canEdit || canDelete) {
    definitions.push({
      key: "actions",
      title: t.actions,
      width: 100,
      align: "right",
      sticky: "right",
      render: (criterion) => (
        <div className="flex justify-end gap-1">
          {canEdit ? (
            <IconButton
              label={t.edit}
              tone="brand"
              className="!h-7 !w-7 !rounded-lg"
              onClick={(event) => {
                event.stopPropagation();
                state.openEdit(criterion);
              }}
            >
              <Pencil size={14} />
            </IconButton>
          ) : null}
          {canDelete ? (
            <IconButton
              label={t.delete}
              tone="danger"
              className="!h-7 !w-7 !rounded-lg"
              onClick={(event) => {
                event.stopPropagation();
                state.openDelete(criterion);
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
    "sheet.columns.criteria",
  );
  const { minPoints, maxPoints } = state.filters;
  const activeFilters = [
    ...(minPoints ? [{ key: "minPoints", label: `${t.minPoints} ${minPoints}` }] : []),
    ...(maxPoints ? [{ key: "maxPoints", label: `${t.maxPointsFilter} ${maxPoints}` }] : []),
  ];

  return (
    <section
      aria-label={t.criteriaTitle}
      className="absolute inset-0 flex min-h-0 min-w-0 overflow-hidden"
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(criterion) => criterion.id}
          isLoading={state.isLoading}
          error={state.listError}
          onRetry={() => void state.reload()}
          pagination={state.pagination}
          onPageChange={state.setPage}
          toolbar={
            <>
              <SheetToolbar
                search={state.searchTerm}
                onSearchChange={state.setSearchTerm}
                searchPlaceholder={t.criteriaSearch}
                filters={<CriteriaFilters state={state} />}
                activeFilters={activeFilters}
                onClearFilters={state.clearFilters}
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
                    {can("criteria.create") ? (
                      <Button size="sm" onClick={state.openCreate}>
                        <Plus size={14} />
                        {t.addCriteria}
                      </Button>
                    ) : null}
                  </>
                }
              />
              {state.searchTerm.trim().length > 0 && state.searchTerm.trim().length < 3 ? (
                <p className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#66758a]">{t.searchHint}</p>
              ) : null}
              {state.invalidRange ? (
                <p role="alert" className="bg-[#fff1f2] px-3 py-2 text-xs text-[#b72e3f]">
                  {t.invalidRange}
                </p>
              ) : null}
            </>
          }
        />
      </div>
      <CriteriaForm state={state} />
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={state.closeDelete}
        onConfirm={() => void state.confirmDelete()}
        title={t.confirmDeleteCriteria}
        subject={state.deleting ? titleFor(state.deleting) : ""}
        description={t.criteriaDeleteWarning}
        pending={state.isDeleting}
        error={state.deleting ? state.actionError : null}
      />
    </section>
  );
}
