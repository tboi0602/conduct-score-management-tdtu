"use client";

import { useMemo, useState } from "react";
import type { SelectOption } from "@/components/ui/CustomSelect";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import type { EventDeliveryMode, EventType, StudentEventFilters } from "@/types/events";

export type StudentEventTab = "all" | "recommended" | "mine";
export const studentEventViews = ["", "UPCOMING", "ATTENDED", "ABSENT", "CANCELLED"] as const;
export type StudentEventView = (typeof studentEventViews)[number];

export function useStudentEventFilters() {
  const [rawTab, setTab] = useUrlQueryState("tab", "all");
  const [rawView, setView] = useUrlQueryState("view");
  const [term, setTerm] = useUrlQueryState("search");
  const [status, setStatus] = useUrlQueryState("status");
  const [deliveryMode, setDeliveryMode] = useUrlQueryState("deliveryMode");
  const [checkInMode, setCheckInMode] = useUrlQueryState("checkInMode");
  const [type, setType] = useUrlQueryState("type");
  const [organizerId, setOrganizerId] = useUrlQueryState("organizerId");
  const [organizerName, setOrganizerName] = useUrlQueryState("organizerName");
  const [criteriaId, setCriteriaId] = useUrlQueryState("criteriaId");
  const [startsFrom, setStartsFrom] = useUrlQueryState("startsFrom");
  const [startsTo, setStartsTo] = useUrlQueryState("startsTo");
  const [organizerTerm, setOrganizerTerm] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(
    Boolean(status || deliveryMode || organizerId || type || criteriaId || startsFrom || startsTo),
  );
  const search = useDebounce(term.trim(), 500);
  const organizerSearch = useDebounce(organizerTerm.trim(), 500);
  const tab: StudentEventTab = rawTab === "recommended" || rawTab === "mine" ? rawTab : "all";
  const view = studentEventViews.find((item) => item === rawView) ?? "";
  const filters = useMemo<StudentEventFilters>(
    () => ({
      status: (["UPCOMING", "ONGOING", "COMPLETED"] as const).find((item) => item === status),
      deliveryMode: (["ONLINE", "OFFLINE"] as const).find((item) => item === deliveryMode),
      checkInMode:
        deliveryMode === "OFFLINE"
          ? (["ONE_WAY", "TWO_WAY"] as const).find((item) => item === checkInMode)
          : undefined,
      type: (["UNIVERSITY", "FACULTY", "CLASS", "CLUB"] as const).find((item) => item === type),
      organizerId: organizerId || undefined,
      criteriaId: criteriaId || undefined,
      startsFrom: startsFrom || undefined,
      startsTo: startsTo || undefined,
    }),
    [status, deliveryMode, checkInMode, type, organizerId, criteriaId, startsFrom, startsTo],
  );
  const appliedFilters = useMemo(
    () => ({ ...filters, search: search.length >= 3 ? search : undefined }),
    [filters, search],
  );
  function updateFilters(update: (current: StudentEventFilters) => StudentEventFilters) {
    const next = update(filters);
    setStatus(next.status ?? "");
    setCheckInMode(next.checkInMode ?? "");
    setCriteriaId(next.criteriaId ?? "");
    setStartsFrom(next.startsFrom ?? "");
    setStartsTo(next.startsTo ?? "");
  }
  return {
    tab,
    setTab,
    view,
    setView,
    term,
    setTerm,
    filters,
    appliedFilters,
    organizerId,
    organizerName,
    organizerTerm,
    organizerSearch,
    filtersOpen,
    setFiltersOpen,
    updateFilters,
    updateEventType: (value: EventType | undefined) => {
      setType(value ?? "");
      setOrganizerId("");
      setOrganizerName("");
      setOrganizerTerm("");
    },
    updateDeliveryMode: (value: EventDeliveryMode | undefined) => {
      setDeliveryMode(value ?? "");
      if (value !== "OFFLINE") setCheckInMode("");
    },
    updateOrganizerSearch: (value: string) => {
      setOrganizerTerm(value);
      setOrganizerId("");
      setOrganizerName("");
    },
    selectOrganizer: (option: SelectOption | null) => {
      setOrganizerId(option?.value ?? "");
      setOrganizerName(option?.label ?? "");
      setOrganizerTerm("");
    },
    clearFilters: () => {
      setStatus("");
      setDeliveryMode("");
      setCheckInMode("");
      setType("");
      setOrganizerId("");
      setOrganizerName("");
      setCriteriaId("");
      setStartsFrom("");
      setStartsTo("");
      setOrganizerTerm("");
    },
  };
}
