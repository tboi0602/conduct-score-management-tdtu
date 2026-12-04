"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { extractServerErrorMessage, useApi } from "@/hooks/api/useApi";
import { useLifecycleClock } from "@/hooks/shared/useLifecycleClock";
import { attendanceMessages } from "@/i18n/attendance-messages";
import {
  attendanceFailureStore,
  failureCategoryForRejection,
  qrRetryExpiry,
} from "@/lib/attendance-failure-store";
import { getAuthSession } from "@/lib/auth-storage";
import { env } from "@/lib/env";
import { queryKeys } from "@/lib/query-keys";
import { attendanceService } from "@/services/attendance";
import { HttpError } from "@/services/http";
import type { AttendanceFailureCategory, AttendanceFailureDraft } from "@/types/attendance-failure";

const ATTENDANCE_ALREADY_RECORDED = "ATTENDANCE_ALREADY_RECORDED";

function isAlreadyRecorded(error: unknown): boolean {
  return error instanceof HttpError && error.code === ATTENDANCE_ALREADY_RECORDED;
}

type LocationMessages = Record<
  "locationUnsupported" | "locationPermissionDenied" | "locationUnavailable" | "locationTimeout",
  string
>;

class LocationError extends Error {
  constructor(
    message: string,
    readonly code: number,
  ) {
    super(message);
  }
}

function locate(t: LocationMessages) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new LocationError(t.locationUnsupported, 0));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) =>
        reject(
          new LocationError(
            error.code === 1
              ? t.locationPermissionDenied
              : error.code === 3
                ? t.locationTimeout
                : t.locationUnavailable,
            error.code,
          ),
        ),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  });
}

export type StudentCheckInContext = {
  eventId: string;
  eventName: string;
  eventEnd: string;
  eventStart: string;
  direction: "CHECK_IN" | "CHECK_OUT" | null;
};

function failureCategory(error: unknown): AttendanceFailureCategory {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "number"
  ) {
    return error.code === 3 ? "TIMEOUT" : "LOCATION_ERROR";
  }
  if (error instanceof HttpError) {
    if (error.status === 503) return "SERVICE_ERROR";
    if (error.message.toLowerCase().includes("session")) return "SESSION_EXPIRED";
    if (error.message.toLowerCase().includes("qr")) return "QR_ERROR";
    if (error.message.toLowerCase().includes("location")) return "LOCATION_ERROR";
  }
  if (error instanceof TypeError || !navigator.onLine) return "NETWORK_ERROR";
  return "OTHER";
}

export function useStudentCheckIn(token: string, context: StudentCheckInContext) {
  const { locale } = useLanguage();
  const t = attendanceMessages[locale];
  const { showToast } = useToast();
  const action = useApi();
  const inFlight = useRef(false);
  const [submission, setSubmission] = useState<Awaited<
    ReturnType<typeof attendanceService.studentQr>
  > | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const now = useLifecycleClock([
    new Date(context.eventStart).getTime(),
    new Date(context.eventEnd).getTime(),
  ]);
  const notStarted = Boolean(context.eventStart) && now < new Date(context.eventStart).getTime();
  const ended = Boolean(context.eventEnd) && now >= new Date(context.eventEnd).getTime();
  const client = useQueryClient();
  const attemptId = useRef(crypto.randomUUID());
  const localDraft = useRef<AttendanceFailureDraft | null>(null);
  const userId = getAuthSession()?.user.id;
  async function send() {
    if (context.eventStart && Date.now() < new Date(context.eventStart).getTime()) {
      throw new Error(t.notStarted);
    }
    if (context.eventEnd && Date.now() >= new Date(context.eventEnd).getTime()) {
      throw new Error(t.ended);
    }
    let position: GeolocationPosition | null = null;
    try {
      position = await locate(t);
      const response = await attendanceService.studentQr({
        token,
        clientAttemptId: attemptId.current,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: position.coords.accuracy,
      });
      if (userId && response.data.event) {
        const draft: AttendanceFailureDraft = {
          clientAttemptId: attemptId.current,
          userId: userId,
          eventId: response.data.event.id,
          eventName: response.data.event.name,
          eventEnd: response.data.event.timeEnd,
          direction: response.data.direction,
          failedAt: new Date().toISOString(),
          requestId: response.data.requestId,
          failureCategory: "OTHER",
          status: "PENDING",
        };
        localDraft.current = draft;
        await attendanceFailureStore.put(draft);
      }
      return response;
    } catch (error) {
      if (isAlreadyRecorded(error)) {
        await attendanceFailureStore.remove(attemptId.current);
        return null;
      }
      if (userId && context.eventId && context.eventEnd) {
        const draft: AttendanceFailureDraft = {
          clientAttemptId: attemptId.current,
          userId: userId,
          eventId: context.eventId,
          eventName: context.eventName || context.eventId,
          eventEnd: context.eventEnd,
          direction: context.direction,
          failedAt: new Date().toISOString(),
          requestId: null,
          failureCategory: failureCategory(error),
          status: "UNSENT",
          retryExpiresAt: qrRetryExpiry(token),
          retryPayload: position
            ? {
                token,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracyMeters: position.coords.accuracy,
              }
            : undefined,
        };
        localDraft.current = draft;
        await attendanceFailureStore.put(draft);
      }
      throw error;
    }
  }
  const requestId = submission?.data.requestId ?? "";
  async function submit() {
    if (inFlight.current || !token || notStarted || ended || requestId || duplicate) return;
    inFlight.current = true;
    await action.execute(send, {
      fallbackMessage: t.actionError,
      onSuccess: (response) => {
        if (response) {
          setSubmission(response);
        } else {
          setDuplicate(true);
          showToast(t.alreadyAttended);
        }
      },
    });
    inFlight.current = false;
  }
  const request = useQuery({
    queryKey: queryKeys.attendance.request(requestId),
    queryFn: () => attendanceService.myRequest(requestId).then((response) => response.data),
    enabled: Boolean(requestId),
    // Stop on a load error too; the page offers a manual retry.
    refetchInterval: (query) =>
      query.state.error ||
      query.state.data?.status === "ACCEPTED" ||
      query.state.data?.status === "REJECTED"
        ? false
        : 1_500,
  });

  useEffect(() => {
    if (!requestId) return;
    let source: EventSource | null = null;
    let disposed = false;
    void attendanceService
      .studentTicket()
      .then(({ data }) => {
        if (disposed) return;
        source = new EventSource(
          `${env.apiBaseUrl}/api/v1/attendance/stream?ticket=${encodeURIComponent(data.ticket)}`,
        );
        source.addEventListener("message", () => {
          void client.invalidateQueries({ queryKey: queryKeys.attendance.request(requestId) });
        });
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      source?.close();
    };
  }, [client, requestId]);

  useEffect(() => {
    if (!userId || !request.data) return;
    if (request.data.status === "ACCEPTED") {
      void attendanceFailureStore.remove(attemptId.current);
      return;
    }
    if (
      request.data.status === "REJECTED" &&
      request.data.rejectionReason === ATTENDANCE_ALREADY_RECORDED
    ) {
      void attendanceFailureStore.remove(attemptId.current);
      return;
    }
    if (request.data.status === "REJECTED" && context.eventId && context.eventEnd) {
      const existing = localDraft.current;
      const draft: AttendanceFailureDraft = {
        ...existing,
        clientAttemptId: attemptId.current,
        userId: userId,
        eventId: context.eventId,
        eventName: context.eventName || context.eventId,
        eventEnd: context.eventEnd,
        direction: context.direction,
        failedAt: new Date().toISOString(),
        requestId,
        failureCategory: failureCategoryForRejection(request.data.rejectionReason),
        status: "FAILED",
      };
      void (async () => {
        localDraft.current = draft;
        await attendanceFailureStore.put(draft);
      })();
    }
  }, [
    context.direction,
    context.eventEnd,
    context.eventId,
    context.eventName,
    request.data,
    requestId,
    userId,
  ]);

  const alreadyAttended =
    duplicate || request.data?.rejectionReason === ATTENDANCE_ALREADY_RECORDED;

  return {
    submit,
    isSubmitting: action.isLoading,
    actionError: action.error,
    request,
    requestError: request.error
      ? extractServerErrorMessage(request.error, t.requestLoadError)
      : null,
    status: alreadyAttended
      ? ("ACCEPTED" as const)
      : (request.data?.status ?? submission?.data.status),
    alreadyAttended,
    notStarted,
    ended,
  };
}
