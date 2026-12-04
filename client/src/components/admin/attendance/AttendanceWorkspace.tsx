"use client";

import { useCallback, useState } from "react";
import { Barcode, QrCode, Radio } from "lucide-react";
import { AttendanceHeader } from "@/components/admin/attendance/AttendanceHeader";
import { AttendanceImportAction } from "@/components/admin/attendance/AttendanceImportAction";
import { AttendanceQrDrawer } from "@/components/admin/attendance/AttendanceQrDrawer";
import { AttendanceResults } from "@/components/admin/attendance/AttendanceResults";
import { AttendanceScanDrawer } from "@/components/admin/attendance/AttendanceScanDrawer";
import { ManagementError } from "@/components/admin/ManagementFeedback";
import { Button } from "@/components/ui/Button";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { StatusTag } from "@/components/ui/StatusTag";
import { useAttendanceWorkspace } from "@/hooks/attendance/useAttendanceWorkspace";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { attendanceMessages } from "@/i18n/attendance-messages";

export function AttendanceWorkspace({ eventId }: { eventId: string }) {
  const { locale } = useAdminTranslations();
  const { can } = useAdminAccess();
  const t = attendanceMessages[locale];
  const state = useAttendanceWorkspace(eventId);
  const [drawer, setDrawer] = useState<"qr" | "scan" | null>(null);
  const closeDrawer = useCallback(() => setDrawer(null), []);

  if (state.eventQuery.isPending) return <PageLoadingSkeleton />;
  if (state.eventQuery.error) {
    return (
      <ManagementError
        error={state.eventQuery.error}
        fallback={t.actionError}
        retry={() => void state.eventQuery.refetch()}
      />
    );
  }
  const event = state.eventQuery.data;
  if (!event) return null;

  const beforeStart = state.attendanceWindow === "NOT_STARTED";
  const ended = state.attendanceWindow === "ENDED";
  const offline = event.deliveryMode === "OFFLINE";
  const canManageSession = can("attendance.session.manage");
  const canManageAttendance = can("attendance.manage");

  if (beforeStart && offline) {
    return (
      <section className="flex h-full w-full flex-col">
        <AttendanceHeader event={event} attendanceWindow={state.attendanceWindow} />
        <p className="m-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
          {t.notStarted}
        </p>
      </section>
    );
  }

  const directionOptions = [
    { value: "CHECK_IN", label: t.checkIn },
    ...(event.checkInMode === "TWO_WAY" ? [{ value: "CHECK_OUT", label: t.checkOut }] : []),
  ];
  const realtime = {
    CONNECTING: { label: t.realtimeConnecting, tone: "warning" },
    OPEN: { label: t.realtimeConnected, tone: "success" },
    FALLBACK: { label: t.realtimeFallback, tone: "neutral" },
  } as const;
  const hasSession = Boolean(state.sessionQuery.data);
  const notice = ended
    ? offline
      ? t.endedSupplement
      : t.onlineImportAvailable
    : offline
      ? null
      : t.onlineImportAfterEnd;

  const actions = (
    <>
      <span role="status">
        <StatusTag tone={realtime[state.realtimeState].tone}>
          <Radio size={12} className="mr-1.5" />
          {realtime[state.realtimeState].label}
        </StatusTag>
      </span>
      {offline ? (
        <StatusTag tone="info">
          {event.registeredCount}/{event.capacity ?? "∞"}
        </StatusTag>
      ) : null}
      {offline && (canManageSession || hasSession) ? (
        <Button
          size="sm"
          onClick={() => setDrawer("qr")}
          disabled={ended && !hasSession}
          aria-expanded={drawer === "qr"}
        >
          <QrCode size={16} />
          {hasSession ? t.session : t.openSession}
        </Button>
      ) : null}
      {offline && canManageAttendance ? (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setDrawer("scan")}
          aria-expanded={drawer === "scan"}
        >
          <Barcode size={16} />
          {t.scanBarcode}
        </Button>
      ) : null}
      {!offline && canManageAttendance ? (
        <AttendanceImportAction
          eventId={eventId}
          onlinePassingScore={event.onlinePassingScore}
          disabled={!ended}
        />
      ) : null}
    </>
  );

  return (
    <section className="relative flex h-full w-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AttendanceHeader
          event={event}
          attendanceWindow={state.attendanceWindow}
          actions={actions}
        />
        {notice ? (
          <p
            className={`border-b px-4 py-2 text-xs font-semibold ${ended ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}
          >
            {notice}
          </p>
        ) : null}
        <div className="min-h-0 flex-1">
          <AttendanceResults state={state} twoWay={event.checkInMode === "TWO_WAY"} />
        </div>
      </div>
      {offline ? (
        <>
          <AttendanceQrDrawer
            open={drawer === "qr"}
            onClose={closeDrawer}
            eventName={event.name}
            state={state}
            directionOptions={directionOptions}
            canManageSession={canManageSession}
          />
          {canManageAttendance ? (
            <AttendanceScanDrawer
              open={drawer === "scan"}
              onClose={closeDrawer}
              eventName={event.name}
              state={state}
              directionOptions={directionOptions}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
