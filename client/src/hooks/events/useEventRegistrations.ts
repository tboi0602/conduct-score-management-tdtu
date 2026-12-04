"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useApi } from "@/hooks/api/useApi";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { queryKeys } from "@/lib/query-keys";
import { eventRegistrationService } from "@/services/events";
import type { EventRegistration } from "@/types/events";

export function useEventRegistrations(eventId: string) {
  const { t } = useAdminTranslations();
  const api = useApi();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState("");
  const [studentTerm, setStudentTerm] = useState("");
  const [cancelTarget, setCancelTarget] = useState<EventRegistration | null>(null);
  const [trackedEventId, setTrackedEventId] = useState(eventId);
  if (trackedEventId !== eventId) {
    setTrackedEventId(eventId);
    setPage(1);
    setTerm("");
    setStatus("");
    setStudentTerm("");
    setCancelTarget(null);
  }
  const search = useDebounce(term.trim(), 500);
  const studentSearch = useDebounce(studentTerm.trim(), 500);

  const registrations = useQuery({
    queryKey: queryKeys.events.registrations(eventId, search, status, page),
    queryFn: () =>
      eventRegistrationService.managed(
        eventId,
        page,
        20,
        search.length >= 3 ? search : undefined,
        status || undefined,
      ),
    placeholderData: keepPreviousData,
  });

  const students = useQuery({
    queryKey: queryKeys.events.studentOptions(eventId, studentSearch),
    queryFn: () =>
      eventRegistrationService.students(
        eventId,
        1,
        studentSearch.length >= 3 ? studentSearch : undefined,
      ),
    staleTime: 30_000,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
  };

  const add = (studentId: string) =>
    api.execute(() => eventRegistrationService.registerStudent(eventId, studentId), {
      fallbackMessage: t.registrationFailed,
      successMessage: t.registrationSaved,
      onSuccess: async () => {
        await refresh();
      },
    });

  const cancel = (studentId: string) =>
    api.execute(() => eventRegistrationService.cancelStudent(eventId, studentId), {
      fallbackMessage: t.registrationFailed,
      successMessage: t.registrationSaved,
      onSuccess: async () => {
        setCancelTarget(null);
        await refresh();
      },
    });

  const pagination = registrations.data?.pagination ?? {
    page,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };

  const updateTerm = (value: string) => {
    setTerm(value);
    setPage(1);
  };

  const updateStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return {
    registrations,
    students,
    add,
    cancel,
    isMutating: api.isLoading,
    pagination,
    page,
    setPage,
    term,
    updateTerm,
    status,
    updateStatus,
    studentTerm,
    setStudentTerm,
    cancelTarget,
    setCancelTarget,
  };
}
