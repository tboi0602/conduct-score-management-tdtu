"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { extractServerErrorMessage, useApi } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { studentNotificationMessages } from "@/i18n/student-notification-messages";
import { queryKeys } from "@/lib/query-keys";
import { notificationService, type UserNotification } from "@/services/notifications";

type NotificationPage = Awaited<ReturnType<typeof notificationService.mine>> & {
  metadata?: { unread: number };
};

export function useStudentNotifications() {
  const { locale } = useLanguage();
  const t = studentNotificationMessages[locale];
  const access = useAdminAccess();
  const canRead = access.can("notification.read-own");
  const client = useQueryClient();
  const action = useApi();
  const inFlight = useRef(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const list = usePaginatedData<UserNotification, { unread: number }>(
    queryKeys.notifications.list,
    async (page, limit) => {
      const response = await notificationService.mine(page, limit);
      return { ...response, metadata: { unread: response.unread } };
    },
    20,
    { enabled: canRead, staleTime: 30_000 },
  );
  useEffect(() => {
    if (
      canRead &&
      !list.isLoading &&
      !list.isFetching &&
      !list.requestError &&
      list.page > Math.max(1, list.pagination.totalPages)
    ) {
      list.setPage(Math.max(1, list.pagination.totalPages));
    }
  }, [
    canRead,
    list.isLoading,
    list.isFetching,
    list.requestError,
    list.page,
    list.pagination.totalPages,
    list.setPage,
  ]);

  function latestUnread() {
    const latest = client
      .getQueryCache()
      .findAll({ queryKey: queryKeys.notifications.all })
      .filter(
        (query) => typeof (query.state.data as NotificationPage | undefined)?.unread === "number",
      )
      .sort((left, right) => right.state.dataUpdatedAt - left.state.dataUpdatedAt)[0];
    return (
      (latest?.state.data as NotificationPage | undefined)?.unread ?? list.metadata?.unread ?? 0
    );
  }
  function updateAllPages(update: (item: UserNotification) => UserNotification, unread: number) {
    client.setQueriesData<NotificationPage>({ queryKey: queryKeys.notifications.all }, (current) =>
      current
        ? {
            ...current,
            data: current.data.map(update),
            unread,
            metadata: current.metadata ? { ...current.metadata, unread } : undefined,
          }
        : current,
    );
  }
  async function markRead(item: UserNotification) {
    if (!canRead || item.readAt || inFlight.current || list.isFetching) return;
    inFlight.current = true;
    setPendingId(item.id);
    await action.execute(
      async () => {
        // Prevent a response started before this mutation from restoring an old unread count.
        await client.cancelQueries({ queryKey: queryKeys.notifications.all });
        return notificationService.markRead(item.id);
      },
      {
        fallbackMessage: t.actionError,
        onSuccess: ({ data }) => {
          const wasUnread = client
            .getQueriesData<NotificationPage>({ queryKey: queryKeys.notifications.all })
            .some(([, page]) =>
              page?.data.some((cached) => cached.id === data.id && !cached.readAt),
            );
          updateAllPages(
            (cached) => (cached.id === data.id ? data : cached),
            Math.max(0, latestUnread() - (wasUnread ? 1 : 0)),
          );
        },
      },
    );
    inFlight.current = false;
  }
  async function markAllRead() {
    if (!canRead || inFlight.current || list.isFetching || !list.metadata?.unread) return;
    inFlight.current = true;
    setPendingId(null);
    await action.execute(
      async () => {
        await client.cancelQueries({ queryKey: queryKeys.notifications.all });
        return notificationService.markAllRead();
      },
      {
        fallbackMessage: t.actionError,
        onSuccess: () => {
          const readAt = new Date().toISOString();
          updateAllPages((item) => (item.readAt ? item : { ...item, readAt }), 0);
        },
      },
    );
    inFlight.current = false;
  }
  return {
    t,
    locale,
    access,
    canRead,
    list,
    unread: list.metadata?.unread ?? 0,
    markRead,
    markAllRead,
    busy: action.isLoading,
    pendingId,
    actionError: action.error,
    listError: list.requestError ? extractServerErrorMessage(list.requestError, t.loadError) : null,
  };
}
