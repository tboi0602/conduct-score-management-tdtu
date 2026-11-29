"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CalendarDays,
  Eye,
  MapPin,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
  Users,
  ScanLine,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { BulkActionBar } from "@/components/admin/BulkActionBar";
import { ManagementError, ManagementNotice } from "@/components/admin/ManagementFeedback";
import { SelectionCheckbox } from "@/components/admin/SelectionCheckbox";
import { primaryButton } from "@/components/admin/management-styles";
import { PaginationControls } from "@/components/admin/PaginationControls";
import { EventForm } from "@/components/admin/events/EventForm";
import { EventFilters } from "@/components/admin/events/EventFilters";
import { EventDetails } from "@/components/admin/events/EventDetails";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { SheetTable } from "@/components/ui/SheetTable";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { Modal } from "@/components/ui/Modal";
import { EventCardGallery } from "@/components/ui/EventCardGallery";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useEventManagement } from "@/hooks/events/useEventManagement";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import {
  formatDate,
  managementError,
  organizerFacultyName,
  organizerLabel,
  semesterLabel,
} from "@/lib/event-form";
import type { ManagedEvent } from "@/types/events";

export function EventsManagement() {
  const state = useEventManagement();
  const { can } = useAdminAccess();
  const { t, locale } = useAdminTranslations();
  const [viewing, setViewing] = useState<ManagedEvent | null>(null);
  const canDelete = can("event.delete");
  const selection = usePageSelection(canDelete ? state.items.map((item) => item.id) : []);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const router = useRouter();
  const loadDetail = (event: ManagedEvent, action: (detail: ManagedEvent) => void) => {
    void state.loadDetail(event.id).then(action);
  };
  const confirmBulkDelete = async () => {
    try {
      const itemCount = state.items.length;
      const response = await state.bulkDelete.mutateAsync(selection.selectedIds);
      if (
        response.data.succeededIds.length >= itemCount &&
        !state.pagination.hasNextPage &&
        state.page > 1
      ) {
        state.setPage(state.page - 1);
      }
      selection.clear();
      setBulkDeleteOpen(false);
    } catch {
      // The shared mutation reports a localized error and keeps the dialog open.
    }
  };
  const columnDefs: ColumnDef<(typeof state.items)[number]>[] = [
    {
      key: "name",
      title: t.eventName,
      minWidth: 240,
      render: (event) => (
        <div>
          <p className="font-semibold text-[#102a50]">{event.name}</p>
          <p className="text-xs text-[#66758a]">
            {event.organizer ? organizerLabel(event.organizer) : "TDTU"}
          </p>
        </div>
      ),
    },
    {
      key: "semester",
      title: t.semester,
      minWidth: 140,
      render: (event) => semesterLabel(event.semester, t),
    },
    {
      key: "timeStart",
      title: t.timeStart,
      minWidth: 160,
      render: (event) => formatDate(event.timeStart, locale),
    },
    {
      key: "points",
      title: t.points,
      width: 90,
      align: "center",
      render: (event) => event.points,
    },
    {
      key: "status",
      title: t.status,
      width: 130,
      render: (event) => {
        const now = Date.now();
        const start = new Date(event.timeStart).getTime();
        const end = new Date(event.timeEnd).getTime();
        if (now < start)
          return <span className="text-xs font-bold text-amber-700">{t.UPCOMING}</span>;
        if (now <= end)
          return <span className="text-xs font-bold text-[#154a9b]">{t.ONGOING}</span>;
        return <span className="text-xs font-bold text-emerald-700">{t.COMPLETED}</span>;
      },
    },
    {
      key: "actions",
      title: t.actions,
      width: 190,
      align: "right",
      sticky: "right",
      render: (event) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <IconButton label={t.view} onClick={() => loadDetail(event, setViewing)}>
            <Eye size={15} />
          </IconButton>
          {event.deliveryMode === "OFFLINE" && can("event-registration.manage") ? (
            <IconButton
              label={t.registrations}
              tone="brand"
              onClick={() => router.push(`/admin/events/${event.id}/registrations`)}
            >
              <Users size={15} />
            </IconButton>
          ) : null}
          {can("attendance.read") ? (
            <IconButton
              label={t.attendance}
              tone="brand"
              onClick={() => router.push(`/admin/attendance/${event.id}`)}
            >
              <ScanLine size={15} />
            </IconButton>
          ) : null}
          {can("event.update") ? (
            <IconButton
              label={t.edit}
              tone="brand"
              onClick={() => loadDetail(event, state.openEdit)}
            >
              <Pencil size={15} />
            </IconButton>
          ) : null}
          {can("event.delete") ? (
            <IconButton label={t.delete} tone="danger" onClick={() => state.openDelete(event)}>
              <Trash2 size={15} />
            </IconButton>
          ) : null}
        </div>
      ),
    },
  ];
  const { visibleColumns } = useColumns(columnDefs, "sheet.columns.events");
  return (
    <section>
      <AdminPageHeader
        eyebrow={t.activitiesEyebrow}
        title={t.eventTitle}
        description={t.eventDescription}
        action={
          <div className="flex items-center gap-3">
            <IconButton
              label={t.refreshData}
              onClick={() => void state.reload()}
              disabled={state.isFetching}
            >
              <RotateCw size={17} />
            </IconButton>
            {can("event.create") ? (
              <Button type="button" onClick={state.openCreate}>
                <Plus size={17} />
                {t.addEvent}
              </Button>
            ) : null}
          </div>
        }
      />
      <ManagementNotice notice={state.notice} />
      <EventFilters
        searchTerm={state.searchTerm}
        onSearch={state.setSearchTerm}
        onApply={state.applyFilters}
        onClear={state.clearFilters}
      />
      {canDelete && state.items.length > 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#d9e3ee] bg-white px-4 py-3 text-sm font-semibold text-[#52647d]">
          <SelectionCheckbox
            checked={selection.allSelected}
            indeterminate={selection.someSelected}
            onChange={selection.toggleAll}
            label={t.selectAllPage}
          />
          <span>{t.selectAllPage}</span>
        </div>
      ) : null}
      <BulkActionBar count={selection.selectedIds.length} onClear={selection.clear}>
        <Button type="button" variant="danger" onClick={() => setBulkDeleteOpen(true)}>
          <Trash2 size={16} /> {t.deleteSelected}
        </Button>
      </BulkActionBar>
      {state.requestError ? (
        <div className="mt-5 rounded-2xl border border-[#dce4ef] bg-white p-5">
          <ManagementError
            error={state.requestError}
            fallback={t.loadError}
            retry={() => void state.reload()}
          />
        </div>
      ) : null}
      <div className="mt-5 overflow-hidden rounded-2xl border border-[#d9e3ee] bg-white">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(event) => event.id}
          isLoading={state.isLoading || state.isFetching}
          pagination={state.pagination}
          onPageChange={state.setPage}
          onRowClick={(event) => loadDetail(event, setViewing)}
          emptyTitle={t.noData}
          emptyDescription={t.tryFilter}
          rowSelection={
            canDelete
              ? {
                  selectedIds: selection.selectedSet,
                  isAllSelected: selection.allSelected,
                  onToggleRow: selection.toggle,
                  onToggleAll: selection.toggleAll,
                  selectAllLabel: t.selectAllPage,
                  selectRowLabel: (id) => `${t.selectRow}: ${id}`,
                }
              : undefined
          }
        />
      </div>
      <Modal
        open={state.isModalOpen}
        onClose={state.closeModal}
        title={state.editing ? t.editEvent : t.addEvent}
      >
        <EventForm
          key={state.editing?.id ?? "new"}
          event={state.editing}
          saving={state.isSaving}
          error={state.actionError}
          onSubmit={state.submit}
          onCancel={state.closeModal}
        />
      </Modal>
      <EventDetails event={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={state.closeDelete}
        onConfirm={state.confirmDelete}
        title={t.confirmDeleteEvent}
        subject={state.deleting?.name ?? ""}
        description={t.eventDeleteWarning}
        pending={state.isDeleting}
        error={state.actionError ? managementError(state.actionError, t, t.deleteError) : null}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => void confirmBulkDelete()}
        title={t.confirmDeleteSelected}
        subject={t.selectedCount.replace("{count}", String(selection.selectedIds.length))}
        description={t.confirmDeleteSelectedDescription}
        pending={state.bulkDelete.isPending}
        confirmLabel={t.deleteSelected}
      />
    </section>
  );
}
