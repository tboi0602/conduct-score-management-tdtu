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
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useEventsColumns } from "@/hooks/events/useEventsColumns";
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
  const { allColumns, visibleColumns, hiddenKeys, toggleColumn } = useEventsColumns({
    onView: (event) => loadDetail(event, setViewing),
    onEdit: (event) => loadDetail(event, state.openEdit),
    onDelete: (event) => state.openDelete(event),
  });
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <BulkActionBar count={selection.selectedIds.length} onClear={selection.clear}>
        <Button type="button" variant="danger" onClick={() => setBulkDeleteOpen(true)}>
          <Trash2 size={16} /> {t.deleteSelected}
        </Button>
      </BulkActionBar>
      {state.requestError ? (
        <div className="p-4">
          <ManagementError
            error={state.requestError}
            fallback={t.loadError}
            retry={() => void state.reload()}
          />
        </div>
      ) : null}
      <div className="min-h-0 flex-1">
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
          toolbar={
            <SheetToolbar
              search={state.searchTerm}
              onSearchChange={state.setSearchTerm}
              searchPlaceholder={t.eventSearch}
              columns={allColumns}
              hiddenColumnKeys={hiddenKeys}
              onToggleColumn={toggleColumn}
              actions={
                <div className="flex items-center gap-2">
                  <IconButton
                    label={t.refreshData}
                    onClick={() => void state.reload()}
                    disabled={state.isFetching}
                  >
                    <RotateCw size={16} />
                  </IconButton>
                  {can("event.create") ? (
                    <Button type="button" size="sm" onClick={state.openCreate}>
                      <Plus size={16} />
                      {t.addEvent}
                    </Button>
                  ) : null}
                </div>
              }
            />
          }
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
    </div>
  );
}
