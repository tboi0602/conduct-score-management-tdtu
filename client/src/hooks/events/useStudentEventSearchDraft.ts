"use client";

import { useState } from "react";
import type { StudentEventSearchValues } from "@/hooks/events/useStudentEventFilters";
import type { useStudentEvents } from "@/hooks/events/useStudentEvents";

/** Holds the dialog values until the user applies them; closing discards them. */
export function useStudentEventSearchDraft(state: ReturnType<typeof useStudentEvents>) {
  const [draft, setDraft] = useState<StudentEventSearchValues | null>(null);

  function close() {
    state.setOrganizerTerm("");
    setDraft(null);
  }

  return {
    draft,
    close,
    open: () =>
      setDraft({
        term: state.term,
        status: state.filters.status,
        deliveryMode: state.filters.deliveryMode,
        checkInMode: state.filters.checkInMode,
        organizer: state.selectedOrganizerOption,
        resetHidden: false,
      }),
    update: (values: Partial<StudentEventSearchValues>) =>
      setDraft((current) => (current ? { ...current, ...values } : current)),
    clear: () => {
      state.setOrganizerTerm("");
      setDraft({ term: "", organizer: null, resetHidden: true });
    },
    apply: () => {
      if (!draft) return;
      state.applySearch(draft);
      setDraft(null);
    },
  };
}
