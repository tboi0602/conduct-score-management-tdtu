"use client";

import { ArrowLeft, CheckCircle2, LocateFixed, MapPin, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { attendanceMessages } from "@/i18n/attendance-messages";
import { useStudentCheckIn } from "@/hooks/attendance/useStudentCheckIn";

export function StudentCheckIn({
  token,
  eventId,
  eventName,
  eventEnd,
  eventStart,
  direction,
}: {
  token: string;
  eventId: string;
  eventName: string;
  eventEnd: string;
  eventStart: string;
  direction: "CHECK_IN" | "CHECK_OUT" | null;
}) {
  const router = useRouter();
  const { locale } = useLanguage();
  const t = attendanceMessages[locale];
  const {
    submit,
    isSubmitting,
    actionError,
    requestError,
    alreadyAttended,
    notStarted,
    ended,
    request: requestQuery,
    status,
  } = useStudentCheckIn(token, {
    eventId,
    eventName,
    eventEnd,
    eventStart,
    direction,
  });
  return (
    <section className="mx-auto max-w-xl">
      <Button variant="ghost" onClick={() => router.back()} className="text-[#154a9b]">
        <ArrowLeft size={16} />
        {t.back}
      </Button>
      <div className="relative mt-5 overflow-hidden rounded-[28px] border border-[#d9e3ee] bg-white p-7 text-center shadow-[0_28px_65px_-44px_rgba(16,42,80,.7)] sm:p-9">
        <span className="absolute inset-x-0 top-0 h-1 bg-[#154a9b]" />
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#edf4fc] text-[#154a9b]">
          {status === "ACCEPTED" ? (
            <CheckCircle2 size={30} />
          ) : status === "REJECTED" ? (
            <XCircle size={30} />
          ) : (
            <LocateFixed size={30} />
          )}
        </span>
        <h1 className="mt-5 text-2xl font-bold text-[#102a50]">{t.studentTitle}</h1>
        <p className="mt-2 text-sm leading-6 text-[#66758a]">{t.studentDescription}</p>
        {!token ? (
          <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
            {t.invalidQr}
          </p>
        ) : null}
        {notStarted ? (
          <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-700">
            {t.notStarted}
          </p>
        ) : ended ? (
          <p className="mt-5 rounded-xl bg-slate-100 p-4 text-sm font-semibold text-slate-700">
            {t.ended}
          </p>
        ) : null}
        {status ? (
          <div
            role="status"
            aria-live="polite"
            className={`mt-6 rounded-xl p-4 text-sm font-bold ${status === "ACCEPTED" ? "bg-emerald-50 text-emerald-700" : status === "REJECTED" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}
          >
            {status === "ACCEPTED"
              ? alreadyAttended
                ? t.alreadyAttended
                : t.accepted
              : status === "REJECTED"
                ? `${t.rejected}${requestQuery.data?.rejectionReason ? `: ${requestQuery.data.rejectionReason}` : ""}`
                : t.pending}
          </div>
        ) : (
          <Button
            disabled={!token || notStarted || ended || isSubmitting}
            onClick={() => void submit()}
            loading={isSubmitting}
            className="mt-6 h-auto min-h-12 w-full whitespace-normal py-3"
          >
            {!isSubmitting ? <MapPin size={18} /> : null}
            {isSubmitting ? t.locating : t.sendCheckIn}
          </Button>
        )}
        {actionError ? (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {actionError}
          </p>
        ) : null}
        {requestError ? (
          <div
            role="alert"
            className="mt-4 space-y-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            <p>{requestError}</p>
            <Button
              variant="secondary"
              disabled={requestQuery.isFetching}
              onClick={() => void requestQuery.refetch()}
            >
              {t.retry}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
