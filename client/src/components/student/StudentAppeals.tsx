"use client";

import { Plus, ShieldAlert } from "lucide-react";
import { StudentAppealForm } from "@/components/student/appeals/StudentAppealForm";
import { StudentAppealHistory } from "@/components/student/appeals/StudentAppealHistory";
import { Button } from "@/components/ui/Button";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useStudentAppeals } from "@/hooks/appeals/useStudentAppeals";

export function StudentAppeals() {
  const state = useStudentAppeals();
  const { t, access, form } = state;
  if (access.isLoading) return <PageLoadingSkeleton />;
  if (access.error)
    return (
      <div role="alert" className="space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
        <p>{extractServerErrorMessage(access.error, t.historyLoadError)}</p>
        <Button variant="secondary" onClick={() => void access.retry()}>
          {t.retry}
        </Button>
      </div>
    );
  if (!state.canRead && !state.canCreate)
    return (
      <p role="alert" className="rounded-xl border bg-white p-5 text-sm text-[#52647d]">
        {t.accessDenied}
      </p>
    );
  return (
    <section aria-label={t.title} className="mx-auto max-w-6xl">
      <header className="flex flex-col gap-4 border-b border-[#dfe7f0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-[#154a9b]">
            <ShieldAlert size={17} />
            {t.studentEyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-bold text-[#102a50]">{t.title}</h1>
          <p className="mt-2 text-sm text-[#66758a]">{t.studentSubtitle}</p>
        </div>
        {state.canCreate ? (
          <Button
            onClick={form.openForm}
            disabled={
              state.eligible.isPending || (!state.eligible.isError && !state.eligible.data?.length)
            }
          >
            <Plus size={16} />
            {t.createAppeal}
          </Button>
        ) : null}
      </header>
      {state.canCreate && !form.isOpen && state.eligibleError ? (
        <div role="alert" className="mt-4 space-y-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>{state.eligibleError}</p>
          <Button
            variant="secondary"
            onClick={() => void state.eligible.refetch()}
            disabled={state.eligible.isFetching}
          >
            {t.retry}
          </Button>
        </div>
      ) : null}
      {state.canCreate && state.eligible.isSuccess && !state.eligible.data.length ? (
        <p role="status" className="mt-4 text-sm text-[#52647d]">
          {t.noEligibleEvents}
        </p>
      ) : null}
      {state.canRead ? (
        <StudentAppealHistory state={state} />
      ) : (
        <p role="status" className="mt-6 text-sm text-[#52647d]">
          {t.historyAccessDenied}
        </p>
      )}
      <StudentAppealForm state={state} />
    </section>
  );
}
