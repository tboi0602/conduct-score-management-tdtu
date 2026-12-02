"use client";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  MAX_CRITERIA_POINTS,
  type useCriteriaManagement,
} from "@/hooks/criteria/useCriteriaManagement";

export function CriteriaFilters({ state }: { state: ReturnType<typeof useCriteriaManagement> }) {
  const { t } = state;

  return (
    <form onSubmit={state.applyRange} className="flex shrink-0 items-center gap-2">
      <Input
        aria-label={t.minPoints}
        placeholder={t.minPoints}
        type="number"
        min={0}
        max={MAX_CRITERIA_POINTS}
        step={1}
        value={state.minDraft}
        onChange={(event) => state.setMinDraft(event.target.value)}
        className="w-28"
      />
      <Input
        aria-label={t.maxPointsFilter}
        placeholder={t.maxPointsFilter}
        type="number"
        min={0}
        max={MAX_CRITERIA_POINTS}
        step={1}
        value={state.maxDraft}
        onChange={(event) => state.setMaxDraft(event.target.value)}
        className="w-28"
      />
      <Button type="submit" size="sm" variant="secondary">
        {t.applyFilter}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={state.clearFilters}>
        {t.clearFilter}
      </Button>
    </form>
  );
}
