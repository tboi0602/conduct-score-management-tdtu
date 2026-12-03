"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CalendarDays,
  Eye,
  MapPin,
  Pencil,
  Plus,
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
import { EventRegistrationsPanel } from "@/components/admin/events/EventRegistrationsPanel";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useEventsColumns } from "@/hooks/events/useEventsColumns";
import { useEventOptions, useEventOrganizerOptions } from "@/hooks/events/useEventOptions";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { EventCardGallery } from "@/components/ui/EventCardGallery";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useEventPrefill } from "@/hooks/events/useEventPrefill";
import { useEventManagement } from "@/hooks/events/useEventManagement";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import {
  formatDate,
  managementError,
  organizerFacultyName,
  organizerLabel,
  semesterLabel,
} from "@/lib/event-form";
import type { EventDeliveryMode, EventLifecycleStatus, ManagedEvent } from "@/types/events";

export function EventsManagement() {
  const state = useEventManagement();
  const { can } = useAdminAccess();
  const { t, locale } = useAdminTranslations();
  const [viewing, setViewing] = useState<ManagedEvent | null>(null);
  const [drawerStack, setDrawerStack] = useState<Array<"form" | "detail" | "registrations">>([]);
  const pushDrawer = (drawer: "form" | "detail" | "registrations") =>
    setDrawerStack((prev) => [...prev.filter((d) => d !== drawer), drawer]);
  const popDrawer = (drawer: "form" | "detail" | "registrations") =>
    setDrawerStack((prev) => prev.filter((d) => d !== drawer));
  const topDrawer = drawerStack[drawerStack.length - 1] ?? null;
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
  const [eventParam, setEventParam] = useUrlQueryState("event", "");
  const [panelParam, setPanelParam] = useUrlQueryState("registrations", "");
  useEffect(() => {
    if (!eventParam || viewing?.id === eventParam) return;
    let cancelled = false;
    state
      .loadDetail(eventParam)
      .then((detail) => {
        if (cancelled) return;
        setViewing(detail);
        const keepRegistrations =
          panelParam === "true" &&
          detail.deliveryMode === "OFFLINE" &&
          can("event-registration.manage");
        if (keepRegistrations) {
          popDrawer("detail");
          pushDrawer("registrations");
          return;
        }
        setPanelParam("");
        popDrawer("registrations");
        pushDrawer("detail");
      })
      .catch(() => {
        if (cancelled) return;
        popDrawer("detail");
        popDrawer("registrations");
        setEventParam("");
        setPanelParam("");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventParam]);
  const openRegistrations = () => {
    setPanelParam("true");
    popDrawer("detail");
    pushDrawer("registrations");
  };
  const closeRegistrations = () => {
    setPanelParam("");
    popDrawer("registrations");
    pushDrawer("detail");
  };
  const [searchQuery, setSearchQuery] = useUrlQueryState("search", "");
  const [status, setStatus] = useUrlQueryState("status", "");
  const [deliveryMode, setDeliveryMode] = useUrlQueryState("deliveryMode", "");
  const [criteriaId, setCriteriaId] = useUrlQueryState("criteriaId", "");
  const [semesterId, setSemesterId] = useUrlQueryState("semesterId", "");
  const [organizerId, setOrganizerId] = useUrlQueryState("organizerId", "");

  const criteriaQuery = useEventOptions("criteria");
  const semesterQuery = useEventOptions("semesters");
  const organizerQuery = useEventOrganizerOptions(null, () => undefined);

  const { prefill, clearPrefill } = useEventPrefill({
    criteria: criteriaQuery.data?.data ?? [],
    semesters: semesterQuery.data?.data ?? [],
    enabled: can("event.create"),
    onReady: () => {
      pushDrawer("form");
      state.openCreate();
    },
  });

  const criteriaOptions = (criteriaQuery.data?.data ?? []).map((c) => ({
    value: c.id,
    label: "title" in c ? c.title : c.id,
  }));
  const semesterOptions = (semesterQuery.data?.data ?? []).map((s) => ({
    value: s.id,
    label: "year" in s ? semesterLabel(s, t) : s.id,
  }));
  const organizerOptions = organizerQuery.items.map((o) => ({
    value: o.id,
    label: organizerLabel(o),
  }));

  const applyFilterPatch = (
    patch: Partial<
      Record<"status" | "deliveryMode" | "criteriaId" | "semesterId" | "organizerId", string>
    >,
  ) => {
    const next = { status, deliveryMode, criteriaId, semesterId, organizerId, ...patch };
    state.applyFilters({
      ...state.filters,
      status: (next.status || undefined) as EventLifecycleStatus | undefined,
      deliveryMode: (next.deliveryMode || undefined) as EventDeliveryMode | undefined,
      criteriaId: next.criteriaId || undefined,
      semesterId: next.semesterId || undefined,
      organizerId: next.organizerId || undefined,
    });
  };

  const { allColumns, visibleColumns, hiddenKeys, toggleColumn } = useEventsColumns({
    status,
    onStatusChange: (value) => {
      setStatus(value);
      applyFilterPatch({ status: value });
    },
    deliveryMode,
    onDeliveryModeChange: (value) => {
      setDeliveryMode(value);
      applyFilterPatch({ deliveryMode: value });
    },
    criteriaId,
    criteriaOptions,
    onCriteriaChange: (value) => {
      setCriteriaId(value);
      applyFilterPatch({ criteriaId: value });
    },
    semesterId,
    semesterOptions,
    onSemesterChange: (value) => {
      setSemesterId(value);
      applyFilterPatch({ semesterId: value });
    },
    organizerId,
    organizerOptions,
    onOrganizerChange: (value) => {
      setOrganizerId(value);
      applyFilterPatch({ organizerId: value });
    },
    onEdit: (event) => {
      pushDrawer("form");
      void loadDetail(event, state.openEdit);
    },
    onDelete: (event) => state.openDelete(event),
  });
  return (
    <div className="flex h-full w-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <BulkActionBar
          count={selection.selectedIds.length}
          onClear={selection.clear}
          hasActiveFilters={Boolean(
            status || deliveryMode || criteriaId || semesterId || organizerId,
          )}
        >
          <IconButton
            label={t.deleteSelected}
            tone="danger"
            className="!h-7 !w-7"
            onClick={() => setBulkDeleteOpen(true)}
          >
            <Trash2 size={13} />
          </IconButton>
        </BulkActionBar>
        <div className="min-h-0 flex-1">
          <SheetTable
            columns={visibleColumns}
            data={state.items}
            rowKey={(event) => event.id}
            isLoading={state.isLoading || state.isFetching}
            error={state.requestError ? managementError(state.requestError, t, t.loadError) : null}
            onRetry={() => void state.reload()}
            pagination={state.pagination}
            onPageChange={state.setPage}
            onRowClick={(event) => {
              setEventParam(event.id);
            }}
            activeRowId={state.isModalOpen ? state.editing?.id : eventParam}
            emptyTitle={t.noData}
            emptyDescription={t.tryFilter}
            toolbar={
              <SheetToolbar
                collapsibleFiltersOnMobile
                search={searchQuery || state.searchTerm}
                onSearchChange={(value) => {
                  setSearchQuery(value);
                  state.setSearchTerm(value);
                }}
                searchPlaceholder={t.eventSearch}
                columns={allColumns}
                hiddenColumnKeys={hiddenKeys}
                onToggleColumn={toggleColumn}
                activeFilters={[
                  ...(status
                    ? [
                        {
                          key: "status",
                          label: `${t.status}: ${t[status as "UPCOMING" | "ONGOING" | "COMPLETED"]}`,
                        },
                      ]
                    : []),
                  ...(deliveryMode
                    ? [
                        {
                          key: "deliveryMode",
                          label: `${t.deliveryMode}: ${t[deliveryMode as "OFFLINE" | "ONLINE"]}`,
                        },
                      ]
                    : []),
                  ...(criteriaId
                    ? [
                        {
                          key: "criteriaId",
                          label: `${t.criterion}: ${criteriaOptions.find((o) => o.value === criteriaId)?.label ?? criteriaId}`,
                        },
                      ]
                    : []),
                  ...(semesterId
                    ? [
                        {
                          key: "semesterId",
                          label: `${t.semester}: ${semesterOptions.find((o) => o.value === semesterId)?.label ?? semesterId}`,
                        },
                      ]
                    : []),
                  ...(organizerId
                    ? [
                        {
                          key: "organizerId",
                          label: `${t.organizer}: ${organizerOptions.find((o) => o.value === organizerId)?.label ?? organizerId}`,
                        },
                      ]
                    : []),
                ]}
                onClearFilters={() => {
                  setSearchQuery("");
                  setStatus("");
                  setDeliveryMode("");
                  setCriteriaId("");
                  setSemesterId("");
                  setOrganizerId("");
                  state.clearFilters();
                }}
                actions={
                  <div className="flex items-center gap-2">
                    {can("event.create") ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          clearPrefill();
                          pushDrawer("form");
                          state.openCreate();
                        }}
                      >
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
      </div>
      <OpsDetailDrawer
        open={state.isModalOpen && topDrawer === "form"}
        onClose={() => {
          popDrawer("form");
          clearPrefill();
          state.closeModal();
        }}
        title={state.editing ? t.editEvent : t.addEvent}
      >
        <EventForm
          key={state.editing?.id ?? "new"}
          event={state.editing}
          prefill={state.editing ? null : prefill}
          saving={state.isSaving}
          error={state.actionError}
          onSubmit={state.submit}
          onCancel={() => {
            popDrawer("form");
            clearPrefill();
            state.closeModal();
          }}
        />
      </OpsDetailDrawer>
      <EventDetails
        event={topDrawer === "detail" ? viewing : null}
        onClose={() => {
          popDrawer("detail");
          setViewing(null);
          setEventParam("");
        }}
        onOpenRegistrations={openRegistrations}
      />
      <EventRegistrationsPanel
        event={topDrawer === "registrations" ? viewing : null}
        onClose={closeRegistrations}
      />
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
