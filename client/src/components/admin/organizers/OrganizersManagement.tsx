"use client";

import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { BulkActionBar } from "@/components/admin/BulkActionBar";
import { OrganizerForm } from "@/components/admin/organizers/OrganizerForm";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useOrganizerManagement } from "@/hooks/organizers/useOrganizerManagement";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { useDrawerUrl } from "@/hooks/ui/useDrawerUrl";
import { organizerLabel } from "@/lib/event-form";
import type { OrganizingUnit } from "@/types/events";

const formId = "organizer-form";
const searchHintId = "organizer-search-hint";

export function OrganizersManagement() {
  const state = useOrganizerManagement();
  const { t, copy, selection } = state;
  const searchLength = state.searchTerm.trim().length;
  const showSearchHint = searchLength > 0 && searchLength < 3;
  const definitions: ColumnDef<OrganizingUnit>[] = [
    {
      key: "code",
      title: copy.code,
      width: 140,
      render: (unit) => <span className="font-mono font-semibold">{unit.code}</span>,
    },
    {
      key: "name",
      title: copy.name,
      minWidth: 220,
      render: (unit) =>
        unit.type === "CLASS" ? (unit.class?.name ?? unit.code) : organizerLabel(unit),
    },
    { key: "type", title: copy.type, minWidth: 155, render: (unit) => t[unit.type] },
    {
      key: "faculty",
      title: copy.faculty,
      minWidth: 180,
      render: (unit) => unit.faculty?.name ?? "—",
    },
    {
      key: "events",
      title: copy.events,
      width: 90,
      align: "center",
      render: (unit) => unit._count.events,
    },
  ];

  if (state.canEdit || state.canDelete) {
    definitions.push({
      key: "actions",
      title: copy.actions,
      width: 120,
      align: "right",
      sticky: "right",
      render: (unit) =>
        unit.type === "CLUB" ? (
          <div className="flex justify-end gap-1">
            {state.canEdit ? (
              <IconButton
                label={copy.edit}
                tone="brand"
                className="!h-7 !w-7 !rounded-lg"
                onClick={(event) => {
                  event.stopPropagation();
                  state.openEdit(unit);
                }}
              >
                <Pencil size={14} />
              </IconButton>
            ) : null}
            {state.canDelete ? (
              <IconButton
                label={copy.remove}
                tone="danger"
                className="!h-7 !w-7 !rounded-lg"
                onClick={(event) => {
                  event.stopPropagation();
                  state.openDelete(unit);
                }}
              >
                <Trash2 size={14} />
              </IconButton>
            ) : null}
          </div>
        ) : (
          <span className="text-xs font-semibold text-[#66758a]">{copy.system}</span>
        ),
    });
  }
  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(
    definitions,
    "sheet.columns.organizers",
  );

  // Only clubs are editable; faculty and class units are maintained by the system.
  const isEditable = (unit: OrganizingUnit) => state.canEdit && unit.type === "CLUB";
  useDrawerUrl({
    items: state.items.filter(isEditable),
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
      aria-label={copy.title}
      className="relative flex h-full w-full min-w-0 overflow-hidden"
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(unit) => unit.id}
          isLoading={state.isLoading || state.isFetching}
          error={state.listError}
          pagination={state.pagination}
          onPageChange={state.setPage}
          onRowClick={(unit) => {
            if (isEditable(unit)) state.openEdit(unit);
          }}
          activeRowId={state.isModalOpen ? state.editing?.id : null}
          onRetry={() => void state.reload()}
          rowSelection={
            state.canDelete
              ? {
                  selectedIds: selection.selectedSet,
                  isAllSelected: selection.allSelected,
                  isRowSelectable: (id) => state.selectableSet.has(id),
                  onToggleRow: (id) => {
                    if (!state.isFetching) selection.toggle(id);
                  },
                  onToggleAll: () => {
                    if (!state.isFetching) selection.toggleAll();
                  },
                  selectAllLabel: t.selectAllPage,
                  selectRowLabel: (id) => {
                    const unit = state.items.find((item) => item.id === id);
                    return unit ? `${t.selectRow} · ${organizerLabel(unit)}` : t.selectRow;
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
                filters={
                  <div className="flex w-full min-w-0 max-w-64 items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <Input
                        type="search"
                        aria-label={copy.search}
                        aria-describedby={showSearchHint ? searchHintId : undefined}
                        placeholder={copy.search}
                        prefixIcon={<Search size={14} />}
                        value={state.searchTerm}
                        onChange={(event) => state.setSearchTerm(event.target.value)}
                      />
                    </div>
                    {state.searchTerm ? (
                      <IconButton label={t.clearFilter} onClick={state.clearSearch}>
                        <X size={14} />
                      </IconButton>
                    ) : null}
                  </div>
                }
                actions={
                  state.canCreate ? (
                    <Button size="sm" aria-label={copy.add} onClick={state.openCreate}>
                      <Plus size={14} />
                      <span className="hidden sm:inline">{copy.add}</span>
                    </Button>
                  ) : undefined
                }
              />
              {showSearchHint ? (
                <p id={searchHintId} className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]">
                  {t.searchHint}
                </p>
              ) : null}
              {state.canDelete ? (
                <BulkActionBar count={selection.selectedIds.length} onClear={selection.clear}>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={state.isFetching}
                    onClick={state.openBulkDelete}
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
        title={state.editing ? copy.editTitle : copy.addTitle}
        storageKey="ops.drawer.width.organizers"
        fullWidthOnMobile
        footer={
          <>
            <Button variant="secondary" disabled={state.isSaving} onClick={state.closeModal}>
              {copy.cancel}
            </Button>
            <Button type="submit" form={formId} loading={state.isSaving}>
              {copy.save}
            </Button>
          </>
        }
      >
        {state.isModalOpen ? (
          <OrganizerForm key={state.editing?.id ?? "new"} id={formId} state={state} />
        ) : null}
      </OpsDetailDrawer>
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={state.closeDelete}
        onConfirm={() => void state.confirmDelete()}
        title={copy.deleteTitle}
        subject={state.deleting ? organizerLabel(state.deleting) : ""}
        description={copy.deleteHint}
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
