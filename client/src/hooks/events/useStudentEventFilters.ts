"use client";

import { useMemo, useState } from "react";
import type { SelectOption } from "@/components/ui/CustomSelect";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import type { CheckInMode, EventDeliveryMode, StudentEventFilters } from "@/types/events";

export type StudentEventTab = "all" | "recommended" | "mine";
export const studentEventViews = ["", "UPCOMING", "ATTENDED", "ABSENT", "CANCELLED"] as const;
export type StudentEventView = (typeof studentEventViews)[number];

export interface StudentEventSearchValues {
  term: string;
  status?: StudentEventFilters["status"];
  deliveryMode?: EventDeliveryMode;
  checkInMode?: CheckInMode;
  organizer: SelectOption | null;
  /** Also drop URL-only filters (type, criteria, dates) that have no field in the dialog. */
  resetHidden: boolean;
}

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
  function applySearch(values: StudentEventSearchValues) {
    setTerm(values.term.trim());
    setStatus(values.status ?? "");
    setDeliveryMode(values.deliveryMode ?? "");
    setCheckInMode(values.deliveryMode === "OFFLINE" ? (values.checkInMode ?? "") : "");
    setOrganizerId(values.organizer?.value ?? "");
    setOrganizerName(values.organizer?.label ?? "");
    setOrganizerTerm("");
    if (values.resetHidden) {
      setType("");
      setCriteriaId("");
      setStartsFrom("");
      setStartsTo("");
    }
  }
  return {
    tab,
    setTab,
    view,
    setView,
    term,
    filters,
    appliedFilters,
    organizerId,
    organizerName,
    organizerTerm,
    organizerSearch,
    setOrganizerTerm,
    applySearch,
  };
}
