"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { studentEventMessages } from "@/i18n/student-event-messages";

function stopVideoStream(video: HTMLVideoElement | null) {
  const stream = video?.srcObject as MediaStream | null;
  stream?.getTracks().forEach((track) => track.stop());
  if (video) video.srcObject = null;
}

export function useQrCamera(enabled: boolean) {
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const scanHandledRef = useRef(false);
  // The camera opens as soon as the page is shown; it only turns off after an error or a scan.
  const [cameraActive, setCameraActive] = useState(true);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!enabled || !cameraActive) {
      controlsRef.current?.stop();
      controlsRef.current = null;
      stopVideoStream(video);
      setCameraStarting(false);
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(t.scannerCameraSecureContext);
      setCameraStarting(false);
      setCameraActive(false);
      return;
    }

    let cancelled = false;
    let sessionControls: IScannerControls | null = null;
    const reader = new BrowserQRCodeReader(undefined, {
      delayBetweenScanAttempts: 150,
      delayBetweenScanSuccess: 1000,
    });
    scanHandledRef.current = false;
    setCameraError("");
    setCameraStarting(true);
    const startTimer = window.setTimeout(
      () =>
        void reader
          .decodeFromConstraints(
            {
              audio: false,
              video: {
                facingMode: { ideal: "environment" },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
            },
            video ?? undefined,
            (result) => {
              if (!result || cancelled || scanHandledRef.current) return;
              try {
                const url = new URL(result.getText(), window.location.origin);
                if (url.pathname !== "/events/check-in" || !url.searchParams.get("token")) {
                  setCameraError(t.scannerInvalidQr);
                  return;
                }
                scanHandledRef.current = true;
                controlsRef.current?.stop();
                stopVideoStream(video);
                setCameraStarting(false);
                setCameraActive(false);
                router.push(`${url.pathname}${url.search}`);
              } catch {
                setCameraError(t.scannerReadError);
              }
            },
          )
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
            if (cancelled) {
              stopVideoStream(video);
              return;
            }
            const name = error instanceof DOMException || error instanceof Error ? error.name : "";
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
          }),
      0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      sessionControls?.stop();
      if (controlsRef.current === sessionControls) controlsRef.current = null;
      stopVideoStream(video);
    };
  }, [
    enabled,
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

  return {
    videoRef,
    cameraActive,
    cameraStarting,
    cameraError,
    retryCamera: () => {
      if (!enabled) return;
      setCameraError("");
      setCameraActive(true);
    },
  };
}
