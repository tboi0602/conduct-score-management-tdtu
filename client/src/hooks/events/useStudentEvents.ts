"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useStudentEventActions } from "@/hooks/events/useStudentEventActions";
import {
  useStudentEventFilters,
  type StudentEventTab,
  type StudentEventView,
} from "@/hooks/events/useStudentEventFilters";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { studentEventMessages } from "@/i18n/student-event-messages";
import { organizerLabel } from "@/lib/event-form";
import { queryKeys } from "@/lib/query-keys";
import { eventRegistrationService } from "@/services/events";
import type { MyEventRegistration, PublicEvent } from "@/types/events";

export { studentEventViews } from "@/hooks/events/useStudentEventFilters";

export function useStudentEvents() {
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];
  const access = useAdminAccess();
  const canRead = access.can("event.read");
  const canReadMine = access.can("event-registration.read");
  const canRegister = access.can("event-registration.create");
  const canCancel = access.can("event-registration.delete");
  const filters = useStudentEventFilters();
  const enabled = canRead && (filters.tab !== "mine" || canReadMine);
  const listKey =
    filters.tab === "mine"
      ? queryKeys.studentEvents.mine(filters.view)
      : filters.tab === "recommended"
        ? queryKeys.studentEvents.recommended(filters.appliedFilters)
        : queryKeys.studentEvents.list(filters.appliedFilters);
  const list = usePaginatedData<PublicEvent | MyEventRegistration>(
    listKey,
    (page, limit) =>
      filters.tab === "mine"
        ? eventRegistrationService.mine(page, limit, filters.view || undefined)
        : filters.tab === "recommended"
          ? eventRegistrationService.recommended(page, limit, filters.appliedFilters)
          : eventRegistrationService.discover(page, limit, filters.appliedFilters),
    12,
    { enabled, staleTime: 30_000 },
  );
  const organizerSearch = filters.organizerSearch.length >= 3 ? filters.organizerSearch : undefined;
  const organizers = useQuery({
    queryKey: queryKeys.studentEvents.organizerOptions(filters.filters.type, organizerSearch),
    queryFn: () => eventRegistrationService.organizerOptions(filters.filters.type, organizerSearch),
    enabled:
      canRead &&
      filters.tab !== "mine" &&
      (filters.organizerSearch.length === 0 || filters.organizerSearch.length >= 3),
    staleTime: 5 * 60_000,
  });
  const actions = useStudentEventActions(canRegister, canCancel, t);
  const selectedOrganizer = organizers.data?.data.find((item) => item.id === filters.organizerId);
  const selectedOrganizerOption = filters.organizerId
    ? {
        value: filters.organizerId,
        label: selectedOrganizer
          ? organizerLabel(selectedOrganizer)
          : filters.organizerName || t.organizer,
      }
    : null;

  // Cancellation can remove the final row on the last page; only clamp authoritative results.
  useEffect(() => {
    if (
      enabled &&
      !list.isLoading &&
      !list.isFetching &&
      !list.requestError &&
      list.page > Math.max(1, list.pagination.totalPages)
    ) {
      list.setPage(Math.max(1, list.pagination.totalPages));
    }
  }, [
    enabled,
    list.isLoading,
    list.isFetching,
    list.requestError,
    list.page,
    list.pagination.totalPages,
    list.setPage,
  ]);

  function change(action: () => void) {
    action();
    list.setPage(1);
  }
  return {
    ...filters,
    ...actions,
    access,
    canRead,
    canReadMine,
    canRegister,
    canCancel,
    enabled,
    locale,
    t,
    list,
    organizers,
    selectedOrganizerOption,
    organizerTerm: selectedOrganizerOption?.label ?? filters.organizerTerm,
    items: list.items.map((item) =>
      "event" in item
        ? {
            event: { ...item.event, registrationStatus: item.status },
            participation: item.participationStatus,
          }
        : { event: item, participation: undefined },
    ),
    listError: list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null,
    organizerError: organizers.error
      ? extractServerErrorMessage(organizers.error, t.organizerLoadError)
      : null,
    activeFilterCount: Object.values(filters.filters).filter(Boolean).length,
    selectTab: (value: StudentEventTab) => change(() => filters.setTab(value)),
    selectView: (value: StudentEventView) => change(() => filters.setView(value)),
    updateTerm: (value: string) => change(() => filters.setTerm(value)),
    updateFilters: (update: Parameters<typeof filters.updateFilters>[0]) =>
      change(() => filters.updateFilters(update)),
    updateEventType: (value: Parameters<typeof filters.updateEventType>[0]) =>
      change(() => filters.updateEventType(value)),
    updateDeliveryMode: (value: Parameters<typeof filters.updateDeliveryMode>[0]) =>
      change(() => filters.updateDeliveryMode(value)),
    updateOrganizerSearch: (value: string) => change(() => filters.updateOrganizerSearch(value)),
    selectOrganizer: (value: Parameters<typeof filters.selectOrganizer>[0]) =>
      change(() => filters.selectOrganizer(value)),
    clearFilters: () => change(filters.clearFilters),
  };
}
