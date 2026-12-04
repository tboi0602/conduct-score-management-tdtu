"use client";

import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useStudentEventActions } from "@/hooks/events/useStudentEventActions";
import { useLifecycleClock } from "@/hooks/shared/useLifecycleClock";
import { studentEventMessages } from "@/i18n/student-event-messages";
import { queryKeys } from "@/lib/query-keys";
import { parseEventIdFromSlug } from "@/lib/slug";
import { eventRegistrationService } from "@/services/events";

export function useStudentEventDetail(slug: string) {
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];
  const access = useAdminAccess();
  const canRead = access.can("event.read");
  const eventId = parseEventIdFromSlug(slug);
  const query = useQuery({
    queryKey: queryKeys.studentEvents.detail(eventId),
    queryFn: async () => (await eventRegistrationService.detail(eventId)).data,
    enabled: canRead && Boolean(eventId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const eventData = query.data;
  const startTime = eventData ? new Date(eventData.timeStart).getTime() : 0;
  const endTime = eventData ? new Date(eventData.timeEnd).getTime() : 0;
  const registrationStart = eventData?.registrationStart
    ? new Date(eventData.registrationStart).getTime()
    : null;
  const registrationEnd = eventData?.registrationEnd
    ? new Date(eventData.registrationEnd).getTime()
    : null;
  const now = useLifecycleClock([
    startTime,
    endTime,
    registrationStart,
    registrationEnd === null ? null : registrationEnd + 1,
  ]);
  const online = eventData?.deliveryMode === "ONLINE";
  const isRegistered = eventData?.registrationStatus === "REGISTERED";
  const isFull = eventData?.remainingSlots === 0;
  const isPendingReg = registrationStart !== null && now < registrationStart;
  const isRegOpen =
    !online &&
    registrationStart !== null &&
    registrationEnd !== null &&
    now >= registrationStart &&
    now <= registrationEnd &&
    now < endTime;
  const canRegister = canRead && access.can("event-registration.create");
  const canCancel =
    canRead &&
    access.can("event-registration.delete") &&
    registrationEnd !== null &&
    now <= registrationEnd;
  const actions = useStudentEventActions(canRegister, canCancel, t);
  const requestError = access.error ?? query.error;

  return {
    ...actions,
    t,
    locale,
    eventData,
    now,
    startTime,
    endTime,
    online,
    isRegistered,
    isFull,
    isPendingReg,
    isRegOpen,
    canRead,
    canRegister,
    canCancel,
    canOpenGoogleForm: online && now >= startTime && now < endTime,
    isLoading: access.isLoading || (canRead && Boolean(eventId) && query.isPending),
    isFetching: access.isLoading || query.isFetching,
    error: requestError ? extractServerErrorMessage(requestError, t.detailLoadError) : null,
    retry: () => (access.error ? access.retry() : query.refetch()),
    register: () => {
      if (eventData && !online && !isRegistered && isRegOpen && !isFull) {
        return actions.register(eventData.id);
      }
    },
    openCancel: () => {
      if (eventData && !online && isRegistered && canCancel) actions.openCancel(eventData);
    },
  };
}
