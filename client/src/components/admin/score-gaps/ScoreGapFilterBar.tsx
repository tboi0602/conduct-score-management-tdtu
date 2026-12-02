"use client";

import { scoreGapFilterOptions } from "@/components/admin/score-gaps/scoreGapFilterOptions";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import type { ScoreGapFilterState } from "@/hooks/score-gap/useScoreGapFilters";
import { scoreGapMessages } from "@/i18n";

export function ScoreGapFilterBar({
  state,
  criteria,
}: {
  state: ScoreGapFilterState;
  /** Omit to hide the criterion filter (the demand report covers every criterion). */
  criteria?: Array<{ id: string; title: string }>;
}) {
  const { locale } = useLanguage();
  const t = scoreGapMessages[locale];
  const selects = scoreGapFilterOptions(state, locale, criteria);
  const searchLength = state.searchTerm.trim().length;
  const activeFilters = selects.flatMap((select) => {
    const option = select.options.find((item) => item.value === select.value);
    return option ? [{ key: select.key, label: option.label }] : [];
  });

  return (
    <div className="shrink-0">
      <SheetToolbar
        search={state.searchTerm}
        onSearchChange={state.setSearchTerm}
        searchPlaceholder={t.search}
        activeFilters={activeFilters}
        onClearFilters={state.clear}
        collapsibleFiltersOnMobile
        filters={
          <>
            <CustomSelect
              value={state.semesterId}
              onChange={state.setSemesterId}
              placeholder={t.semester}
              options={state.semesterOptions}
              className="w-44 shrink-0"
            />
            {selects.map((select) => (
              <CustomSelect
                key={select.key}
                value={select.value}
                onChange={select.onChange}
                placeholder={select.placeholder}
                options={select.options}
                disabled={select.disabled}
                searchable
                className="w-44 shrink-0"
              />
            ))}
            {state.selected.target ? (
              <div className="w-40 shrink-0">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={state.within}
                  onChange={(event) => state.setWithin(event.target.value)}
                  placeholder={t.within}
                  aria-label={t.within}
                />
              </div>
            ) : null}
          </>
        }
      />
      {searchLength > 0 && searchLength < 3 ? (
        <p className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#66758a]">{t.searchHint}</p>
      ) : null}
    </div>
  );
}
