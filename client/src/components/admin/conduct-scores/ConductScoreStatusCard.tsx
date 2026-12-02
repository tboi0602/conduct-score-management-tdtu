"use client";

import { CircleCheckBig, FilePenLine, LockKeyhole, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusTag } from "@/components/ui/StatusTag";
import type { useConductScoreDetail } from "@/hooks/conduct-score/useConductScoreDetail";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";

export function ConductScoreStatusCard({
  state,
}: {
  state: ReturnType<typeof useConductScoreDetail>;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  return (
    <article className="overflow-hidden rounded-2xl border border-[#d7e1ed] bg-white">
      <div className={`h-1 ${state.isFinal ? "bg-[#16856d]" : "bg-[#154a9b]"}`} />
      <div className="flex flex-col gap-5 p-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#edf4fc] text-[#154a9b]">
            {state.isFinal ? <CircleCheckBig size={22} /> : <FilePenLine size={22} />}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#718096]">
              {t.status}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-[#102a50]">
                {state.isFinal ? t.final : t.provisional}
              </h2>
              <StatusTag tone={state.isFinal ? "success" : "info"}>
                {state.isFinal ? t.final : t.draft}
              </StatusTag>
            </div>
            <p className="mt-2 text-sm leading-6 text-[#66758a]">
              {state.isFinal ? t.finalStatusDescription : t.draftStatusDescription}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {state.canAdjust ? (
            <Button
              disabled={state.busy || Boolean(state.status.action)}
              onClick={state.adjustment.openForm}
            >
              <Plus size={16} />
              {t.adjustment}
            </Button>
          ) : null}
          {state.canFinalize ? (
            <Button
              variant="secondary"
              disabled={state.busy || state.adjustment.open}
              onClick={() => state.status.open("finalize")}
            >
              <LockKeyhole size={16} />
              {t.finalize}
            </Button>
          ) : null}
          {state.canReopen ? (
            <Button
              variant="secondary"
              disabled={state.busy}
              onClick={() => state.status.open("reopen")}
            >
              <RotateCcw size={16} />
              {t.reopen}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
