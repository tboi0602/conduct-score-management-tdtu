"use client";

import { Skeleton } from "boneyard-js/react";
import { AlertTriangle, Camera, CameraOff, QrCode, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { IconButton } from "@/components/ui/IconButton";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useQrAttempt } from "@/hooks/attendance/useQrAttempt";
import { useQrCamera } from "@/hooks/attendance/useQrCamera";
import type { AttendanceFailureCategory } from "@/types/attendance-failure";

export function StudentQrScanner() {
  const state = useQrAttempt();
  const camera = useQrCamera(state.canScan);
  const { t, locale, failures } = state;
  const { cameraActive, cameraStarting, cameraError } = camera;
  const failureLabels: Record<AttendanceFailureCategory, string> = {
    NETWORK_ERROR: t.failureNetwork,
    QR_ERROR: t.failureQr,
    SESSION_EXPIRED: t.failureSessionExpired,
    TIMEOUT: t.failureTimeout,
    LOCATION_ERROR: t.failureLocation,
    SERVICE_ERROR: t.failureService,
    OTHER: t.failureOther,
  };
  if (state.access.isLoading) return <PageLoadingSkeleton />;
  if (!state.canScan) {
    return (
      <section
        role="alert"
        className="space-y-3 rounded-xl border bg-white p-5 text-sm text-[#52647d]"
      >
        <p>
          {state.access.error
            ? extractServerErrorMessage(state.access.error, t.loadError)
            : t.scannerAccessDenied}
        </p>
        {state.access.error ? (
          <Button variant="secondary" onClick={() => void state.access.retry()}>
            {t.retry}
          </Button>
        ) : null}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl">
      <header className="border-b border-[#e6d9dc] pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#154a9b]">
          <QrCode size={17} /> {t.studentPortal}
        </div>
        <h1 className="mt-3 text-3xl font-bold text-[#102a50]">{t.scannerTitle}</h1>
        <p className="mt-2 text-sm text-[#66758a]">{t.scannerDescription}</p>
      </header>

      <div className="mt-7 overflow-hidden rounded-3xl border border-[#d9e3ee] bg-white p-5 shadow-[0_20px_48px_-40px_rgba(16,42,80,.6)] sm:p-7">
        <div className="mx-auto w-full max-w-lg">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#171717]">
            <video
              aria-label={t.scannerTitle}
              ref={camera.videoRef}
              className="h-full w-full object-cover"
              muted
              playsInline
            />
            {cameraActive ? (
              <>
                <div className="pointer-events-none absolute inset-[15%] rounded-2xl border-2 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,.3)]" />
                <Camera
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/80"
                  size={28}
                />
              </>
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-[#101826] px-6 text-center text-white">
                <div>
                  <CameraOff className="mx-auto text-white/70" size={42} />
                  <p className="mt-3 text-sm text-white/70">{t.scannerCameraInactive}</p>
                </div>
              </div>
            )}
          </div>
          <Button
            variant={cameraActive ? "danger" : "primary"}
            loading={cameraStarting}
            disabled={cameraStarting}
            onClick={camera.toggleCamera}
            className="mt-4 h-auto min-h-11 w-full whitespace-normal py-2.5"
          >
            {cameraStarting ? null : cameraActive ? <CameraOff size={18} /> : <Camera size={18} />}
            {cameraStarting
              ? t.scannerOpeningCamera
              : cameraActive
                ? t.scannerCloseCamera
                : t.scannerOpenCamera}
          </Button>
          {cameraError ? (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700"
            >
              {cameraError}
            </p>
          ) : null}
        </div>
      </div>

      <article className="mt-7 rounded-3xl border border-[#d9e3ee] bg-white p-5 shadow-[0_20px_48px_-40px_rgba(16,42,80,.6)] sm:p-6">
        <div className="flex items-center gap-2 text-[#154a9b]">
          <AlertTriangle size={20} />
          <h2 className="font-bold">{t.scannerFailuresTitle}</h2>
        </div>
        <p className="mt-2 text-sm text-[#66758a]">{t.scannerFailuresDescription}</p>
        {state.isLoading ? (
          <Skeleton
            name="qr-attempt-history"
            loading
            initialBones={{
              name: "qr-attempt-history",
              viewportWidth: 768,
              width: 768,
              height: 112,
              bones: [[0, 12, 100, 80, 12]],
            }}
            className="mt-4"
          >
            <div />
          </Skeleton>
        ) : null}
        {state.loadError ? (
          <div
            role="alert"
            className="mt-4 space-y-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            <p>{state.loadError}</p>
            <Button
              variant="secondary"
              disabled={state.isFetching}
              onClick={() => void state.retry()}
            >
              {t.retry}
            </Button>
          </div>
        ) : null}
        <div className="mt-4 space-y-3">
          {failures.map((failure) => (
            <div
              key={failure.clientAttemptId}
              className="flex items-start justify-between gap-4 rounded-xl border border-[#d9e3ee] p-4"
            >
              <div>
                <strong className="text-[#102a50]">{failure.eventName}</strong>
                <p className="mt-1 text-sm text-[#154a9b]">
                  {failureLabels[failure.failureCategory]}
                </p>
                <p className="mt-1 text-xs text-[#66758a]">
                  {new Date(failure.failedAt).toLocaleString(locale)}
                </p>
              </div>
              <IconButton
                label={t.scannerDeleteRecord}
                onClick={() => state.openDelete(failure)}
                disabled={state.isDeleting}
                className="shrink-0"
              >
                <Trash2 size={17} />
              </IconButton>
            </div>
          ))}
          {!state.isLoading && !state.loadError && !failures.length ? (
            <p className="py-6 text-center text-sm text-[#8b747b]">{t.scannerNoFailures}</p>
          ) : null}
        </div>
      </article>
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={state.closeDelete}
        onConfirm={state.confirmDelete}
        title={t.scannerDeleteTitle}
        subject={state.deleting?.eventName}
        description={t.scannerDeleteDescription}
        pending={state.isDeleting}
        error={state.deleteError}
        confirmLabel={t.confirm}
        cancelLabel={t.close}
        pendingLabel={t.processing}
      />
    </section>
  );
}
