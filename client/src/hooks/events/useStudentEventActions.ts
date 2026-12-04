"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useApi } from "@/hooks/api/useApi";
import { queryKeys } from "@/lib/query-keys";
import { eventRegistrationService } from "@/services/events";
import type { PaginatedResponse } from "@/types/admin";
import type { PublicEvent } from "@/types/events";
import type { studentEventMessages } from "@/i18n/student-event-messages";

export function useStudentEventActions(
  canRegister: boolean,
  canCancel: boolean,
  t: (typeof studentEventMessages)["vi"] | (typeof studentEventMessages)["en"],
) {
  const client = useQueryClient();
  const action = useApi();
  const inFlight = useRef(false);
  const [cancelling, setCancelling] = useState<PublicEvent | null>(null);
  const [pendingEventId, setPendingEventId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<"register" | "cancel" | null>(null);

  async function reconcile(event: PublicEvent) {
    client.setQueryData(queryKeys.studentEvents.detail(event.id), event);
    client.setQueriesData<PaginatedResponse<PublicEvent>>(
      { queryKey: queryKeys.studentEvents.listAll },
      (current) =>
        current
          ? { ...current, data: current.data.map((item) => (item.id === event.id ? event : item)) }
          : current,
    );
    // Registration responses do not contain the registration ID or paginated membership/order.
    await Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.studentEvents.mineAll }),
      client.invalidateQueries({ queryKey: queryKeys.studentEvents.recommendedAll }),
    ]);
  }

  async function perform(kind: "register" | "cancel", eventId: string) {
    if (inFlight.current || (kind === "register" ? !canRegister : !canCancel)) return;
    inFlight.current = true;
    setPendingEventId(eventId);
    setPendingAction(kind);
    await action.execute(
      () =>
        kind === "register"
          ? eventRegistrationService.register(eventId)
          : eventRegistrationService.cancel(eventId),
      {
        fallbackMessage: t.actionError,
        successMessage: kind === "register" ? t.registerSuccess : t.cancelSuccess,
        // A conflict means the cached slots or registration state are out of date.
        onError: (_, error) => {
          if ((error as { status?: number }).status === 409) {
            void client.invalidateQueries({ queryKey: queryKeys.studentEvents.all });
          }
        },
        onSuccess: async ({ data }) => {
          await reconcile(data);
          setCancelling(null);
        },
      },
    );
    setPendingEventId(null);
    setPendingAction(null);
    inFlight.current = false;
  }
  return {
    cancelling,
    pendingEventId,
    pendingAction,
    busy: action.isLoading,
    actionError: action.error,
    register: (id: string) => perform("register", id),
    confirmCancel: () => {
      if (cancelling) void perform("cancel", cancelling.id);
    },
    openCancel: (event: PublicEvent) => {
      if (!canCancel || inFlight.current) return;
      action.clearError();
      setCancelling(event);
    },
    closeCancel: () => {
      if (inFlight.current) return;
      action.clearError();
      setCancelling(null);
    },
  };
}
