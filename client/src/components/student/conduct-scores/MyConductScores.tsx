"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ConductScoreReport } from "@/components/conduct-scores/ConductScoreReport";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useMyConductScores } from "@/hooks/conduct-score/useMyConductScores";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

export function MyConductScores() {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const state = useMyConductScores();
  if (state.access.isLoading) return <PageLoadingSkeleton />;
  if (!state.access.error && !state.canRead) {
    return (
      <p role="alert" className="rounded-xl border bg-white p-5 text-sm text-[#52647d]">
        {t.readAccessDenied}
      </p>
    );
  }
  return (
    <section className="mx-auto max-w-5xl">
      <header className="flex flex-col gap-4 border-b border-[#dfe7f0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="h-px w-7 bg-[#154a9b]" />
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#154a9b]">
              {t.myTitle}
            </p>
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-[-.035em] text-[#102a50] sm:text-4xl">
            {t.myTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60728a]">{t.mySubtitle}</p>
        </div>
        <CustomSelect
          className="w-full sm:w-56"
          value={state.semesterId}
          onChange={state.setSemesterId}
          placeholder={t.semester}
          ariaLabel={t.semester}
          disabled={!state.canRead || state.semesters.isPending || !state.semesterOptions.length}
          options={state.semesterOptions}
        />
      </header>
      {state.canRead &&
      (state.semesters.isPending || (state.semesterId && state.score.isPending)) ? (
        <div className="mt-6">
          <PageLoadingSkeleton />
        </div>
      ) : null}
      {state.canRead && !state.semesters.isPending && !state.error && !state.semesterId ? (
        <p role="status" className="mt-6 text-sm text-[#52647d]">
          {state.semesters.data?.data.length ? t.selectSemester : t.noSemesters}
        </p>
      ) : null}
      {state.error ? (
        <div role="alert" className="mt-6 space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p>
            {extractServerErrorMessage(
              state.error,
              state.semesters.error ? t.semestersLoadError : t.loadError,
            )}
          </p>
          <Button
            variant="secondary"
            disabled={
              state.access.isLoading || state.semesters.isFetching || state.score.isFetching
            }
            onClick={() => void state.retry()}
          >
            {t.retry}
          </Button>
        </div>
      ) : null}
      {state.score.data ? (
        <div className="mt-7">
          <ConductScoreReport data={state.score.data} blueHeader currentEventResultsOnly />
        </div>
      ) : null}
    </section>
  );
}
