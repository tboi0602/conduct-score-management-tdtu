"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useBarcodeScanner } from "@/hooks/attendance/useBarcodeScanner";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { useAttendanceSessionActions } from "@/hooks/attendance/useAttendanceSessionActions";
import { env } from "@/lib/env";
import { queryKeys } from "@/lib/query-keys";
import { attendanceService } from "@/services/attendance";
import { eventService } from "@/services/events";
import type { AttendanceDirection } from "@/types/attendance";

export type AttendanceRealtimeState = "CONNECTING" | "OPEN" | "FALLBACK";

const SSE_INVALIDATION_DEBOUNCE_MS = 300;
const FALLBACK_POLL_INTERVAL_MS = 15_000;
const SSE_RECONNECT_DELAYS_MS = [2_000, 4_000, 8_000, 16_000, 30_000] as const;

export function attendanceSseReconnectDelay(attempt: number, randomValue = Math.random()): number {
  const baseDelay =
    SSE_RECONNECT_DELAYS_MS[Math.min(Math.max(0, attempt), SSE_RECONNECT_DELAYS_MS.length - 1)];
  const jitterMultiplier = 0.8 + Math.min(1, Math.max(0, randomValue)) * 0.4;
  return Math.min(30_000, Math.round(baseDelay * jitterMultiplier));
}

export function useAttendanceWorkspace(eventId: string) {
  const queryClient = useQueryClient();
  const [direction, setDirection] = useState<AttendanceDirection>("CHECK_IN");
  const [requestedDirection, setListDirection] = useUrlQueryState("direction");
  const [attendanceStatus, setAttendanceStatus] = useState<"ATTENDED" | "LATE">("ATTENDED");
  const [searchTerm, setSearchTerm] = useUrlQueryState("search");
  const [qrImage, setQrImage] = useState("");
  const [clock, setClock] = useState(Date.now());
  const [realtimeState, setRealtimeState] = useState<AttendanceRealtimeState>("CONNECTING");
  const debouncedSearch = useDebounce(searchTerm.trim(), 500);
  const search = debouncedSearch.length >= 3 ? debouncedSearch : "";

  const eventQuery = useQuery({
    queryKey: queryKeys.events.detail(eventId),
    queryFn: () => eventService.get(eventId).then((response) => response.data),
  });
  const sessionQuery = useQuery({
    queryKey: queryKeys.attendance.session(eventId),
    queryFn: () => attendanceService.activeSession(eventId).then((response) => response.data),
    enabled: eventQuery.data?.deliveryMode === "OFFLINE",
    refetchInterval: 15_000,
  });
  const attendanceWindow: "NOT_STARTED" | "OPEN" | "ENDED" = eventQuery.data
    ? clock < new Date(eventQuery.data.timeStart).getTime()
      ? "NOT_STARTED"
      : clock >= new Date(eventQuery.data.timeEnd).getTime()
        ? "ENDED"
        : "OPEN"
    : "OPEN";
  const qrQuery = useQuery({
    queryKey: queryKeys.attendance.qr(eventId),
    queryFn: () => attendanceService.qr(eventId).then((response) => response.data),
    enabled: Boolean(sessionQuery.data) && attendanceWindow === "OPEN",
    refetchInterval: 15_000,
  });
  const listDirection =
    eventQuery.data?.checkInMode !== "ONE_WAY" &&
    (requestedDirection === "CHECK_IN" || requestedDirection === "CHECK_OUT")
      ? requestedDirection
      : "ALL";
  const requests = usePaginatedData(
    queryKeys.attendance.requests(eventId, search, listDirection),
    (page, limit) =>
      attendanceService.requests(
        eventId,
        page,
        search,
        listDirection === "ALL" ? undefined : listDirection,
        limit,
      ),
    20,
    {
      staleTime: 0,
      refetchOnMount: "always",
      refetchOnWindowFocus: true,
      refetchInterval: realtimeState === "OPEN" ? false : FALLBACK_POLL_INTERVAL_MS,
    },
  );

  useEffect(() => {
    if (!qrQuery.data?.scanUrl) {
      setQrImage("");
      return;
    }
    void QRCode.toDataURL(qrQuery.data.scanUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: "M",
    }).then(setQrImage);
  }, [qrQuery.data?.scanUrl]);

  useEffect(() => {
    let source: EventSource | null = null;
    let retryTimer: number | null = null;
    let invalidationTimer: number | null = null;
    let reconnectAttempt = 0;
    let cancelled = false;

    const scheduleInvalidation = () => {
      if (invalidationTimer !== null) return;
      invalidationTimer = window.setTimeout(() => {
        invalidationTimer = null;
        void queryClient.invalidateQueries({
          queryKey: queryKeys.attendance.requestsAll(eventId),
        });
      }, SSE_INVALIDATION_DEBOUNCE_MS);
    };

    const scheduleReconnect = () => {
      setRealtimeState("FALLBACK");
      if (cancelled || retryTimer !== null) return;
      const delay = attendanceSseReconnectDelay(reconnectAttempt);
      reconnectAttempt += 1;
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        void connect();
      }, delay);
    };

    const connect = async () => {
      if (typeof window.EventSource === "undefined") {
        setRealtimeState("FALLBACK");
        return;
      }
      setRealtimeState((current) => (current === "OPEN" ? current : "CONNECTING"));
      try {
        const { data } = await attendanceService.eventTicket(eventId);
        if (cancelled) return;
        source = new window.EventSource(
          `${env.apiBaseUrl}/api/v1/attendance/stream?ticket=${encodeURIComponent(data.ticket)}`,
        );
        source.onopen = () => {
          reconnectAttempt = 0;
          setRealtimeState("OPEN");
        };
        source.addEventListener("message", scheduleInvalidation);
        source.onerror = () => {
          source?.close();
          source = null;
          scheduleReconnect();
        };
      } catch {
        scheduleReconnect();
      }
    };

    void connect();
    return () => {
      cancelled = true;
      source?.close();
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (invalidationTimer !== null) window.clearTimeout(invalidationTimer);
    };
  }, [eventId, queryClient]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const actions = useAttendanceSessionActions({
    eventId,
    direction,
    attendanceStatus,
    realtime: realtimeState === "OPEN",
  });
  const barcode = useBarcodeScanner({
    disabled: actions.submittingScan,
    onSubmit: actions.submitScan,
  });
  const qrSecondsRemaining = qrQuery.data
    ? Math.max(0, Math.ceil((new Date(qrQuery.data.expiresAt).getTime() - clock) / 1_000))
    : null;

  return {
    eventQuery,
    sessionQuery,
    requests,
    direction,
    setDirection,
    listDirection,
    setListDirection,
    attendanceStatus,
    setAttendanceStatus,
    searchTerm,
    setSearchTerm,
    qrImage,
    qrSecondsRemaining,
    ...actions,
    barcode,
    attendanceWindow,
    realtimeState,
  };
}
