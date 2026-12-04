"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { StudentEventFilters } from "@/components/student/events/StudentEventFilters";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useStudentEventSearchDraft } from "@/hooks/events/useStudentEventSearchDraft";
import type { useStudentEvents } from "@/hooks/events/useStudentEvents";

export function StudentEventSearchDialog({
  state,
}: {
  state: ReturnType<typeof useStudentEvents>;
}) {
  const { t } = state;
  const search = useStudentEventSearchDraft(state);
  const { draft } = search;
  const termLength = draft?.term.trim().length ?? 0;
  const termTooShort = termLength > 0 && termLength < 3;

  return (
    <>
      <Button
        variant="secondary"
        aria-haspopup="dialog"
        onClick={search.open}
        className="w-full min-w-0 !justify-start sm:w-80"
      >
        <Search size={17} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left font-normal">
          {state.term || t.search}
        </span>
        <SlidersHorizontal size={17} className="shrink-0" />
        {state.activeFilterCount ? (
          <span className="rounded-full bg-[#154a9b] px-2 py-0.5 text-xs text-white">
            {state.activeFilterCount}
          </span>
        ) : null}
      </Button>
      <Modal open={Boolean(draft)} onClose={search.close} title={t.searchTitle}>
        {draft ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!termTooShort) search.apply();
            }}
          >
            <Input
              autoFocus
              value={draft.term}
              onChange={(event) => search.update({ term: event.target.value })}
              placeholder={t.search}
              aria-label={t.search}
              prefixIcon={<Search size={17} />}
            />
            {termTooShort ? (
              <p role="status" className="text-xs text-[#718096]">
                {t.searchHint}
              </p>
            ) : null}
            <StudentEventFilters state={state} values={draft} onChange={search.update} />
            <div className="flex flex-col-reverse gap-2 pt-24 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={search.clear} className="sm:mr-auto">
                {t.clearFilters}
              </Button>
              <Button variant="secondary" onClick={search.close}>
                {t.dismiss}
              </Button>
              <Button type="submit" disabled={termTooShort}>
                {t.applyFilters}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </>
  );
}
