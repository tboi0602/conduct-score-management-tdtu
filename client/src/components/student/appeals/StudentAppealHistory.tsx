"use client";

import { FileImage } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { StatusTag, type StatusTagTone } from "@/components/ui/StatusTag";
import type { useStudentAppeals } from "@/hooks/appeals/useStudentAppeals";
import { appealFailureMessages } from "@/i18n/management-messages";
import type { AppealStatus } from "@/types/appeal";

const statusTone: Record<AppealStatus, StatusTagTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

export function StudentAppealHistory({ state }: { state: ReturnType<typeof useStudentAppeals> }) {
  const { t, history } = state;
  if (history.isPending) {
    return (
      <div className="mt-6">
        <PageLoadingSkeleton />
      </div>
    );
  }
  return (
    <section aria-label={t.historyTitle} className="mt-6 space-y-4">
      <h2 className="text-lg font-bold text-[#102a50]">{t.historyTitle}</h2>
      {state.historyError ? (
        <div role="alert" className="space-y-2 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <p>{state.historyError}</p>
          <Button
            variant="secondary"
            onClick={() => void history.refetch()}
            disabled={history.isFetching}
          >
            {t.retry}
          </Button>
        </div>
      ) : null}
      {state.evidenceError ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.evidenceError}
        </p>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {(history.data?.data ?? []).map((item) => (
          <article
            key={item.id}
            className="min-w-0 rounded-xl border border-[#d9e3ee] bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="break-words font-semibold text-[#263b58]">{item.event.name}</h3>
                <p className="mt-1 text-xs text-[#718096]">
                  {t.attemptLabel} {item.attemptNumber}
                </p>
              </div>
              <StatusTag tone={statusTone[item.status]}>{t.statusLabels[item.status]}</StatusTag>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm text-[#52647d]">
              {item.explanation}
            </p>
            {item.failureCategory ? (
              <p className="mt-2 text-xs font-semibold text-amber-700">
                {t.deviceFailure} {appealFailureMessages[item.failureCategory][state.locale]}
              </p>
            ) : null}
            {item.reviewNote ? (
              <p className="mt-2 rounded-lg bg-[#f6f8fb] p-2 text-sm text-[#52647d]">
                <span className="font-semibold">{t.reviewNote}: </span>
                {item.reviewNote}
              </p>
            ) : null}
            <div className="mt-3">
              <Button
                variant="ghost"
                size="sm"
                loading={state.viewingEvidenceId === item.id}
                disabled={state.viewingEvidenceId !== null}
                onClick={() => void state.openEvidence(item.id)}
              >
                <FileImage size={16} />
                {t.viewEvidence}
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!state.historyError && !history.data?.data.length ? (
        <p
          role="status"
          className="rounded-xl border border-[#d9e3ee] bg-white p-8 text-center text-sm text-[#718096]"
        >
          {t.noHistory}
        </p>
      ) : null}
    </section>
  );
}
