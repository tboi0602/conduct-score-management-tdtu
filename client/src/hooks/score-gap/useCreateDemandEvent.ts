"use client";

import { useRouter } from "next/navigation";

import type { CriterionDemand } from "@/types/score-gap";

/** Opens the event form prefilled with what a criterion still needs. */
export function useCreateDemandEvent(semesterId: string) {
  const router = useRouter();
  return (row: CriterionDemand) => {
    const query = new URLSearchParams({
      newCriteria: row.criteriaId,
      newSemester: semesterId,
      newPoints: String(row.suggestedPoints || Math.ceil(row.avgMissing)),
      newCapacity: String(row.suggestedCapacity || row.studentsMissing),
    });
    router.push(`/admin/events?${query.toString()}`);
  };
}
