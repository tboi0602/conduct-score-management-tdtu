"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { AlertTriangle, CameraOff, LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { studentEventMessages } from "@/i18n/student-event-messages";
import {
  attendanceFailureStore,
  failureCategoryForRejection,
} from "@/lib/attendance-failure-store";
import { getAuthSession } from "@/lib/auth-storage";
import { attendanceService } from "@/services/attendance";
import type { AttendanceFailureCategory, AttendanceFailureDraft } from "@/types/attendance-failure";

function stopVideoStream(video: HTMLVideoElement | null): void {
  const stream = video?.srcObject as MediaStream | null;
  stream?.getTracks().forEach((track) => track.stop());
  if (video) video.srcObject = null;
}

export function StudentQrScanner() {
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];
  const failureLabels: Record<AttendanceFailureCategory, string> = {
    NETWORK_ERROR: t.failureNetwork,
    QR_ERROR: t.failureQr,
    SESSION_EXPIRED: t.failureSessionExpired,
    TIMEOUT: t.failureTimeout,
    LOCATION_ERROR: t.failureLocation,
    SERVICE_ERROR: t.failureService,
    OTHER: t.failureOther,
  };
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const scanHandledRef = useRef(false);
  // The camera opens as soon as the page is shown; it only turns off after an error or a scan.
  const [cameraActive, setCameraActive] = useState(true);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [failures, setFailures] = useState<AttendanceFailureDraft[]>([]);

  const refreshFailures = useCallback(async () => {
    const session = getAuthSession();
    if (!session) return;
    const drafts = await attendanceFailureStore.listForUser(session.user.id);
    const now = Date.now();
    const visible: AttendanceFailureDraft[] = [];

    for (const draft of drafts) {
      const end = new Date(draft.eventEnd).getTime();
      if (!Number.isFinite(end)) continue;
      if (now > end + 7 * 24 * 60 * 60 * 1000) {
        await attendanceFailureStore.remove(draft.clientAttemptId);
        continue;
      }
      if (now <= end) continue;
      try {
        const response = await attendanceService.myAttempt(draft.clientAttemptId);
        const request = response.data.request;
        if (request?.status === "ACCEPTED") {
          await attendanceFailureStore.remove(draft.clientAttemptId);
          continue;
        }
        if (request?.status === "PENDING") continue;
        const reconciled: AttendanceFailureDraft = {
          ...draft,
          requestId: request?.id ?? draft.requestId,
          failureCategory: request
            ? failureCategoryForRejection(request.rejectionReason)
            : draft.failureCategory,
          status: "FAILED",
        };
        await attendanceFailureStore.put(reconciled);
        visible.push(reconciled);
      } catch {
        if (draft.status === "FAILED") visible.push(draft);
      }
    }
    setFailures(visible.sort((a, b) => b.failedAt.localeCompare(a.failedAt)));
  }, []);

  useEffect(() => {
    void refreshFailures();
    const online = () => void refreshFailures();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [refreshFailures]);

  useEffect(() => {
    if (!cameraActive) {
      controlsRef.current?.stop();
      controlsRef.current = null;
      stopVideoStream(videoRef.current);
      return;
    }

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(t.scannerCameraSecureContext);
      setCameraActive(false);
      return;
    }

    let cancelled = false;
    let sessionControls: IScannerControls | null = null;
    const reader = new BrowserQRCodeReader(undefined, {
      delayBetweenScanAttempts: 150,
      delayBetweenScanSuccess: 1000,
    });
    const constraints: MediaStreamConstraints = {
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    };

    scanHandledRef.current = false;
    setCameraError("");
    setCameraStarting(true);
    const startTimer = window.setTimeout(
      () =>
        void reader
          .decodeFromConstraints(constraints, videoRef.current ?? undefined, (result) => {
            if (!result || cancelled || scanHandledRef.current) return;
            try {
              const url = new URL(result.getText(), window.location.origin);
              if (url.pathname !== "/events/check-in" || !url.searchParams.get("token")) {
                setCameraError(t.scannerInvalidQr);
                return;
              }

              scanHandledRef.current = true;
              controlsRef.current?.stop();
              stopVideoStream(videoRef.current);
              setCameraActive(false);
              router.push(`${url.pathname}${url.search}`);
            } catch {
              setCameraError(t.scannerReadError);
            }
          })
          .then((controls) => {
            sessionControls = controls;
            if (cancelled) {
              controls.stop();
              return;
            }
            controlsRef.current = controls;
            setCameraStarting(false);
          })
          .catch((error: unknown) => {
            if (!cancelled) {
              const name = error instanceof DOMException ? error.name : "";
              setCameraError(
                name === "NotAllowedError" || name === "SecurityError"
                  ? t.scannerCameraPermissionDenied
                  : name === "NotFoundError" || name === "OverconstrainedError"
                    ? t.scannerCameraNotFound
                    : name === "NotReadableError" || name === "AbortError"
                      ? t.scannerCameraBusy
                      : t.scannerCameraError,
              );
              setCameraStarting(false);
              setCameraActive(false);
            }
          }),
      0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      sessionControls?.stop();
      if (controlsRef.current === sessionControls) controlsRef.current = null;
      stopVideoStream(videoRef.current);
    };
  }, [
    cameraActive,
    router,
    t.scannerCameraBusy,
    t.scannerCameraError,
    t.scannerCameraNotFound,
    t.scannerCameraPermissionDenied,
    t.scannerCameraSecureContext,
    t.scannerInvalidQr,
    t.scannerReadError,
  ]);

  const removeFailure = async (id: string) => {
    await attendanceFailureStore.remove(id);
    setFailures((current) => current.filter((item) => item.clientAttemptId !== id));
  };

  return (
    <section className="mx-auto max-w-4xl">
      <h1 className="sr-only">{t.scannerTitle}</h1>
      <div className="overflow-hidden rounded-3xl border border-[#d9e3ee] bg-white p-5 shadow-[0_20px_48px_-40px_rgba(16,42,80,.6)] sm:p-7">
        <div className="relative mx-auto aspect-square max-w-lg overflow-hidden rounded-2xl bg-[#171717]">
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          {cameraActive ? (
            <>
              <div className="pointer-events-none absolute inset-[15%] rounded-2xl border-2 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,.3)]" />
              {cameraStarting ? (
                <p
                  role="status"
                  className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-semibold text-white"
                >
                  <LoaderCircle className="animate-spin" size={18} />
                  {t.scannerOpeningCamera}
                </p>
              ) : null}
            </>
          ) : (
            <div className="absolute inset-0 grid place-items-center bg-[#101826] px-6 text-center text-white">
              <div>
                <CameraOff className="mx-auto text-white/70" size={42} />
                <p className="mt-3 text-sm text-white/70">{t.scannerCameraInactive}</p>
                {cameraError ? (
                  <Button
                    variant="secondary"
                    className="mt-4"
                    onClick={() => {
                      setCameraError("");
                      setCameraActive(true);
                    }}
                  >
                    {t.retry}
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </div>
        {cameraError ? (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
            {cameraError}
          </p>
        ) : null}
      </div>

      <article className="mt-7 rounded-3xl border border-[#d9e3ee] bg-white p-5 shadow-[0_20px_48px_-40px_rgba(16,42,80,.6)] sm:p-6">
        <div className="flex items-center gap-2 text-[#154a9b]">
          <AlertTriangle size={20} />
          <h2 className="font-bold">{t.scannerFailuresTitle}</h2>
        </div>
        <p className="mt-2 text-sm text-[#66758a]">{t.scannerFailuresDescription}</p>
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
                onClick={() => void removeFailure(failure.clientAttemptId)}
              >
                <Trash2 size={17} />
              </IconButton>
            </div>
          ))}
          {!failures.length ? (
            <p className="py-6 text-center text-sm text-[#8b747b]">{t.scannerNoFailures}</p>
          ) : null}
        </div>
      </article>
    </section>
  );
}
