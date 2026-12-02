"use client";

import { useRouter } from "next/navigation";
import { Barcode, ChevronLeft, ExternalLink, MapPin, QrCode, Radio } from "lucide-react";
import { AttendanceResults } from "@/components/admin/attendance/AttendanceResults";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ManagementError } from "@/components/admin/ManagementFeedback";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useAttendanceWorkspace } from "@/hooks/attendance/useAttendanceWorkspace";
import { attendanceMessages } from "@/i18n/attendance-messages";
import type { AttendanceDirection } from "@/types/attendance";
import { AttendanceImportAction } from "@/components/admin/attendance/AttendanceImportAction";
import { AttendanceCameraScanner } from "@/components/admin/attendance/AttendanceCameraScanner";

export function AttendanceWorkspace({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { locale } = useAdminTranslations();
  const { can } = useAdminAccess();
  const t = attendanceMessages[locale];
  const state = useAttendanceWorkspace(eventId);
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
  const back = (
    <Button variant="ghost" onClick={() => router.back()}>
      <ChevronLeft size={17} />
      {t.backToPrevious}
    </Button>
  );
  if (beforeStart && offline) {
    return (
      <section>
        {back}
        <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900">
          <p className="text-xs font-bold uppercase tracking-[.14em]">{t.upcomingStatus}</p>
          <h1 className="mt-2 text-2xl font-bold">{event.name}</h1>
          <p className="mt-3 text-sm">{t.notStarted}</p>
        </div>
      </section>
    );
  }
  const directionOptions = [
    { value: "CHECK_IN", label: t.checkIn },
    ...(event.checkInMode === "TWO_WAY" ? [{ value: "CHECK_OUT", label: t.checkOut }] : []),
  ];
  const realtimeStatus = {
    CONNECTING: {
      label: t.realtimeConnecting,
      className: "bg-amber-50 text-amber-800",
    },
    OPEN: {
      label: t.realtimeConnected,
      className: "bg-emerald-50 text-emerald-700",
    },
    FALLBACK: {
      label: t.realtimeFallback,
      className: "bg-slate-100 text-slate-700",
    },
  }[state.realtimeState];
  return (
    <section>
      {back}
      <header className="relative mt-4 overflow-hidden rounded-[24px] border border-[#d9e3ee] bg-white p-6 shadow-[0_20px_48px_-40px_rgba(16,42,80,.6)]">
        <span
          className={`absolute inset-y-0 left-0 w-1 ${ended ? "bg-emerald-600" : "bg-blue-600"}`}
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-[#154a9b]">
              {beforeStart ? t.upcomingStatus : ended ? t.completedStatus : t.ongoing}
            </p>
            <h1 className="mt-2 break-words text-2xl font-bold text-[#102a50]">{event.name}</h1>
            {event.deliveryMode === "OFFLINE" ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-[#66758a]">
                <MapPin size={16} />
                {event.location}
              </p>
            ) : event.googleFormUrl ? (
              <a
                href={event.googleFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#154a9b] hover:underline"
              >
                <ExternalLink size={16} />
                {t.openGoogleForm}
              </a>
            ) : (
              <p className="mt-2 text-sm font-semibold text-amber-700">
                {t.googleFormNotConfigured}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              role="status"
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-bold ${realtimeStatus.className}`}
            >
              <Radio size={14} />
              {realtimeStatus.label}
            </span>
            {!offline && canManageAttendance ? (
              <AttendanceImportAction
                eventId={eventId}
                onlinePassingScore={event.onlinePassingScore}
                disabled={!ended}
              />
            ) : null}
            {event.deliveryMode === "OFFLINE" ? (
              <span className="rounded-xl bg-[#edf4fc] px-3 py-2 text-sm font-bold text-[#154a9b]">
                {event.registeredCount}/{event.capacity ?? "∞"}
              </span>
            ) : null}
          </div>
        </div>
      </header>
      {ended ? (
        <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          {event.deliveryMode === "ONLINE" ? t.onlineImportAvailable : t.endedSupplement}
        </p>
      ) : event.deliveryMode === "ONLINE" ? (
        <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">
          {t.onlineImportAfterEnd}
        </p>
      ) : null}
      <div
        className={`mt-5 grid grid-cols-1 items-start gap-5 ${offline ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : ""}`}
      >
        {event.deliveryMode === "OFFLINE" ? (
          <div className="space-y-5">
            <div className="rounded-[22px] border border-[#d9e3ee] bg-white p-5 shadow-[0_18px_42px_-38px_rgba(16,42,80,.55)]">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold text-[#102a50]">
                  <QrCode size={19} />
                  {t.session}
                </h2>
                {state.sessionQuery.data ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <Radio size={13} />
                    {t.ongoing}
                  </span>
                ) : null}
              </div>
              <div className="mt-4">
                <CustomSelect
                  ariaLabel={t.direction}
                  placeholder={t.direction}
                  value={state.direction}
                  disabled={!canManageSession || Boolean(state.sessionQuery.data)}
                  onChange={(value) => state.setDirection(value as AttendanceDirection)}
                  options={directionOptions}
                />
              </div>
              {state.sessionQuery.data && state.qrImage && state.attendanceWindow === "OPEN" ? (
                <div className="mt-4 text-center">
                  <img src={state.qrImage} alt={t.qrAlt} className="mx-auto w-64 rounded-xl" />
                  <p className="mt-2 text-xs text-[#66758a]">
                    {t.qrRefresh}:{" "}
                    {state.qrSecondsRemaining === null ? "—" : `${state.qrSecondsRemaining}s`}
                  </p>
                </div>
              ) : null}
              {canManageSession ? (
                <Button
                  onClick={() =>
                    void (state.sessionQuery.data ? state.closeSession() : state.openSession())
                  }
                  disabled={ended && !state.sessionQuery.data}
                  loading={state.openingSession || state.closingSession}
                  className="mt-4 w-full"
                >
                  {state.sessionQuery.data
                    ? t.closeSession
                    : state.openingSession
                      ? t.getLocation
                      : t.openSession}
                </Button>
              ) : null}
            </div>
            {canManageAttendance ? (
              <div className="rounded-[22px] border border-[#d9e3ee] bg-white p-5 shadow-[0_18px_42px_-38px_rgba(16,42,80,.55)]">
                <h2 className="flex items-center gap-2 font-bold text-[#102a50]">
                  <Barcode size={19} />
                  {t.scanBarcode}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[#66758a]">{t.scannerReady}</p>
                <Input
                  ref={state.barcode.attachInput}
                  aria-label={t.studentCode}
                  autoComplete="off"
                  disabled={state.submittingScan}
                  value={state.barcode.value}
                  onChange={state.barcode.onChange}
                  onKeyDown={state.barcode.onKeyDown}
                  placeholder={t.enterCode}
                  className="mt-4 !h-11 font-mono !text-base font-semibold"
                />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <CustomSelect
                    ariaLabel={t.direction}
                    placeholder={t.direction}
                    value={state.direction}
                    onChange={(value) => state.setDirection(value as AttendanceDirection)}
                    options={directionOptions}
                  />
                  <CustomSelect
                    ariaLabel={t.result}
                    placeholder={t.result}
                    value={state.attendanceStatus}
                    onChange={(value) => state.setAttendanceStatus(value as "ATTENDED" | "LATE")}
                    options={[
                      { value: "ATTENDED", label: t.attended },
                      { value: "LATE", label: t.late },
                    ]}
                  />
                </div>
                <AttendanceCameraScanner
                  disabled={state.submittingScan}
                  errorText={t.cameraError}
                  openLabel={t.openCamera}
                  stopLabel={t.stopCamera}
                  scanningLabel={t.cameraScanning}
                  onScan={(code) => state.submitScan(code, "STAFF_BARCODE")}
                />
                <Button
                  variant="secondary"
                  onClick={() => void state.barcode.submitManual()}
                  disabled={!state.barcode.value.trim()}
                  loading={state.submittingScan}
                  className="mt-3 w-full"
                >
                  {t.submit}
                </Button>
                <p className="mt-3 text-xs text-[#718096]">{t.manualEnterHint}</p>
              </div>
            ) : null}
          </div>
        ) : null}
        <AttendanceResults state={state} twoWay={event.checkInMode === "TWO_WAY"} />
      </div>
    </section>
  );
}
