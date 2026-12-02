"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/hooks/api/useApi";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { attendanceMessages } from "@/i18n/attendance-messages";
import { queryKeys } from "@/lib/query-keys";
import { attendanceService } from "@/services/attendance";
import type { AttendanceDirection } from "@/types/attendance";

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject();
      return;
    }

    let best: GeolocationPosition | null = null;
    let watchId = 0;
    const stop = () => {
      window.clearTimeout(timer);
      navigator.geolocation.clearWatch(watchId);
    };
    const finish = () => {
      stop();
      if (best) resolve(best);
      else reject();
    };
    const timer = window.setTimeout(finish, 20_000);
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (!best || position.coords.accuracy < best.coords.accuracy) best = position;
        if (position.coords.accuracy <= 100) finish();
      },
      () => {
        stop();
        reject();
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 10_000 },
    );
  });
}

export function useAttendanceSessionActions({
  eventId,
  direction,
  attendanceStatus,
  realtime,
}: {
  eventId: string;
  direction: AttendanceDirection;
  attendanceStatus: "ATTENDED" | "LATE";
  realtime: boolean;
}) {
  const { locale } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const client = useQueryClient();
  const open = useApi();
  const close = useApi();
  const scan = useApi();
  const refreshTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current);
    },
    [eventId],
  );

  function openSession() {
    return open.execute(
      async () => {
        const position = await getCurrentPosition().catch(() => {
          throw new Error(t.locationError);
        });
        return attendanceService.openSession(eventId, {
          direction,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
        });
      },
      {
        fallbackMessage: t.actionError,
        onSuccess: () => {
          void client.invalidateQueries({ queryKey: queryKeys.attendance.session(eventId) });
          void client.invalidateQueries({ queryKey: queryKeys.attendance.qr(eventId) });
        },
      },
    );
  }

  function closeSession() {
    return close.execute(() => attendanceService.closeSession(eventId), {
      fallbackMessage: t.actionError,
      onSuccess: () => {
        client.setQueryData(queryKeys.attendance.session(eventId), null);
        client.removeQueries({ queryKey: queryKeys.attendance.qr(eventId) });
      },
    });
  }

  async function submitScan(code: string, source: "STAFF_BARCODE" | "MANUAL_ENTRY") {
    const result = await scan.execute(
      () =>
        attendanceService.scanManaged(eventId, {
          studentCode: code,
          direction,
          source,
          status: attendanceStatus,
        }),
      {
        fallbackMessage: t.actionError,
        successMessage: t.scanSuccess,
        onSuccess: () => {
          if (realtime) return;
          if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current);
          refreshTimer.current = window.setTimeout(() => {
            refreshTimer.current = null;
            void client.invalidateQueries({ queryKey: queryKeys.attendance.requestsAll(eventId) });
          }, 1_000);
        },
      },
    );
    // The barcode input clears its value only when submission succeeds.
    if (!result) throw new Error(t.actionError);
    return result;
  }

  return {
    openSession,
    closeSession,
    submitScan,
    openingSession: open.isLoading,
    closingSession: close.isLoading,
    submittingScan: scan.isLoading,
  };
}
