"use client";

import Link from "next/link";
import { ArrowLeft, CircleCheckBig, FilePenLine, LockKeyhole, Plus, RotateCcw } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ConductScoreReport } from "@/components/conduct-scores/ConductScoreReport";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { Modal } from "@/components/ui/Modal";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

export function ConductScoreDetails({
  studentId,
  semesterId,
}: {
  studentId: string;
  semesterId: string;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const {
    query,
    adjust,
    finalize,
    reopen,
    criteria,
    semesterId: selectedSemesterId,
    semesters,
  } = useConductScoreDetail(studentId, semesterId);
  const [criteriaId, setCriteriaId] = useState("");
  const [points, setPoints] = useState("");
  const [result, setResult] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [reopenReason, setReopenReason] = useState("");
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [confirming, setConfirming] = useState<"finalize" | "reopen" | null>(null);
  if (!selectedSemesterId && !semesters.isPending) {
    return (
      <section className="space-y-4">
        <Link
          href="/admin/conduct-scores"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#154a9b]"
        >
          <ArrowLeft size={16} />
          {t.back}
        </Link>
        <div
          role={semesters.error ? "alert" : "status"}
          className="space-y-3 rounded-xl border border-[#d7e1ed] bg-white p-5 text-sm text-[#52647d]"
        >
          <p>
            {semesters.error
              ? extractServerErrorMessage(semesters.error, t.loadError)
              : t.selectSemester}
          </p>
          {semesters.error ? (
            <Button
              variant="secondary"
              loading={semesters.isFetching}
              onClick={() => void semesters.refetch()}
            >
              {t.retry}
            </Button>
          ) : null}
        </div>
      </section>
    );
  }
  if (query.isPending) return <PageLoadingSkeleton />;
  if (!query.data)
    return (
      <div role="alert" className="space-y-3 rounded-2xl bg-red-50 p-4 text-red-700">
        <p>{extractServerErrorMessage(query.error, t.loadError)}</p>
        <Button variant="secondary" loading={query.isFetching} onClick={() => void query.refetch()}>
          {t.retry}
        </Button>
      </div>
    );
  const { score } = query.data;
  const isFinal = score?.status === "FINAL";
  const numericPoints = Number(points);
  const adjustmentValid =
    Boolean(criteriaId) &&
    points.trim() !== "" &&
    Number.isInteger(numericPoints) &&
    numericPoints >= -100 &&
    numericPoints <= 100 &&
    Boolean(result.trim()) &&
    Boolean(adjustmentReason.trim());
  const closeAdjustment = () => {
    if (adjust.isPending) return;
    setAdjustmentOpen(false);
    setCriteriaId("");
    setPoints("");
    setResult("");
    setAdjustmentReason("");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!adjustmentValid) return;
    adjust.mutate(
      {
        criteriaId,
        points: numericPoints,
        reason: adjustmentReason.trim(),
        result: result.trim(),
      },
      {
        onSuccess: () => {
          setCriteriaId("");
          setPoints("");
          setResult("");
          setAdjustmentReason("");
          setAdjustmentOpen(false);
        },
      },
    );
  };
  return (
    <section>
      <Link
        href="/admin/conduct-scores"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#154a9b]"
      >
        <ArrowLeft size={16} />
        {t.back}
      </Link>
      <article className="mt-5 overflow-hidden rounded-[24px] border border-[#d7e1ed] bg-white shadow-[0_20px_48px_-38px_rgba(16,42,80,.55)]">
        <div className={`h-1 ${isFinal ? "bg-[#16856d]" : "bg-[#154a9b]"}`} />
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
                isFinal ? "bg-[#e8f5f1] text-[#12705c]" : "bg-[#eaf2fc] text-[#154a9b]"
              }`}
            >
              {isFinal ? (
                <CircleCheckBig size={23} strokeWidth={2.1} />
              ) : (
                <FilePenLine size={23} strokeWidth={2.1} />
              )}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#718096]">
                {t.status}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#102a50]">
                  {isFinal ? t.final : t.provisional}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    isFinal ? "bg-[#e8f5f1] text-[#12705c]" : "bg-[#eaf2fc] text-[#154a9b]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isFinal ? "bg-[#16856d]" : "bg-[#2c6bb7]"
                    }`}
                  />
                  {isFinal ? t.final : t.draft}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#66758a]">
                {isFinal ? t.finalStatusDescription : t.draftStatusDescription}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row md:justify-end">
            {!isFinal ? (
              <Button type="button" onClick={() => setAdjustmentOpen(true)}>
                <Plus size={17} />
                {t.adjustment}
              </Button>
            ) : null}
            {score ? (
              <Button
                variant="secondary"
                type="button"
                disabled={isFinal && reopenReason.trim().length < 5}
                onClick={() => setConfirming(isFinal ? "reopen" : "finalize")}
              >
                {isFinal ? <RotateCcw size={16} /> : <LockKeyhole size={16} />}
                {isFinal ? t.reopen : t.finalize}
              </Button>
            ) : null}
          </div>
        </div>

        {isFinal ? (
          <div className="border-t border-[#e5ebf3] bg-[#f8fafc] px-5 py-5 sm:px-6">
            <div className="max-w-3xl">
              <Textarea
                label={t.reopenReason}
                value={reopenReason}
                onChange={(event) => setReopenReason(event.target.value)}
                minLength={5}
                maxLength={500}
                placeholder={t.reopenReasonPlaceholder}
                rows={3}
                aria-describedby="conduct-score-reopen-hint"
              />
              <p id="conduct-score-reopen-hint" className="mt-2 text-xs font-medium text-[#718096]">
                {t.reopenReasonHint}
              </p>
            </div>
          </div>
        ) : null}
      </article>
      <div className="mt-5">
        <ConductScoreReport data={query.data} />
      </div>

      <Modal
        open={adjustmentOpen}
        onClose={closeAdjustment}
        title={t.adjustment}
        description={t.adjustmentDescription}
        size="md"
      >
        <form onSubmit={submit} className="space-y-5">
          <div className="text-sm font-semibold text-[#40546f]">
            <p className="mb-1.5">{t.criteria}</p>
            <CustomSelect
              ariaLabel={t.criteria}
              value={criteriaId}
              onChange={(value) => {
                setCriteriaId(value);
                const criterion = criteria.data?.data.find((item) => item.id === value);
                setPoints(criterion ? String(criterion.defaultPoints) : "");
              }}
              placeholder={t.criteria}
              options={(criteria.data?.data ?? []).map((item) => ({
                value: item.id,
                label: item.title,
              }))}
            />
          </div>
          <Input
            label={t.result}
            required
            maxLength={100}
            value={result}
            onChange={(event) => setResult(event.target.value)}
            placeholder={t.resultPlaceholder}
          />
          <Input
            label={t.points}
            required
            type="number"
            min={-100}
            max={100}
            step={1}
            value={points}
            onChange={(event) => setPoints(event.target.value)}
          />
          <Textarea
            label={t.reason}
            required
            maxLength={500}
            value={adjustmentReason}
            onChange={(event) => setAdjustmentReason(event.target.value)}
            rows={4}
          />
          <div className="flex flex-col-reverse gap-3 border-t border-[#e6ebf2] pt-5 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              type="button"
              disabled={adjust.isPending}
              onClick={closeAdjustment}
            >
              {t.cancel}
            </Button>
            <Button
              type="submit"
              loading={adjust.isPending}
              disabled={adjust.isPending || !adjustmentValid}
            >
              {adjust.isPending ? t.saving : t.save}
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming === "finalize")
            finalize.mutate(undefined, { onSuccess: () => setConfirming(null) });
          else
            reopen.mutate(reopenReason.trim(), {
              onSuccess: () => {
                setConfirming(null);
                setReopenReason("");
              },
            });
        }}
        title={confirming === "finalize" ? t.finalize : t.reopen}
        subject={confirming === "finalize" ? t.confirmFinalize : t.confirmReopen}
        pending={finalize.isPending || reopen.isPending}
      />
    </section>
  );
}
