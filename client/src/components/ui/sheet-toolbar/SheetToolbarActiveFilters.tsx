"use client";

import { Button } from "@/components/ui/Button";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";

/** Floating pill that lists the active search/filters with a "clear filters" action. */
export function SheetToolbarActiveFilters({
  search,
  activeFilters,
  onClear,
}: {
  search: string;
  activeFilters: Array<{ key: string; label: string }>;
  onClear: () => void;
}) {
  const { t } = useAdminTranslations();
  return (
    <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-[#bfd0e8] bg-white/95 px-4 py-2 text-xs text-[#263b58] shadow-lg shadow-[#154a9b]/15 backdrop-blur-sm">
      <span className="font-medium text-[#52647d]">{t.filteringBy}</span>
      {search ? (
        <span className="rounded-full bg-[#edf4fc] px-2 py-0.5 font-semibold text-[#154a9b]">
          &ldquo;{search}&rdquo;
        </span>
      ) : null}
      {activeFilters.map((filter) => (
        <span
          key={filter.key}
          className="rounded-full bg-[#edf4fc] px-2 py-0.5 font-semibold text-[#154a9b]"
        >
          {filter.label}
        </span>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onClear}
        className="!h-6 !rounded-full !px-2 text-xs text-[#b72e3f] hover:bg-[#fff1f2]"
      >
        {t.clearFilters}
      </Button>
    </div>
  );
}
