"use client";

import { Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";

const CHIP_CLASS =
  "inline-flex max-w-[220px] items-center gap-1 rounded-full bg-white/[.12] px-2.5 py-1 font-semibold text-white ring-1 ring-inset ring-white/20";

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
    <div className="fixed bottom-5 left-1/2 z-40 hidden max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full bg-[#154273] py-1.5 pl-3 pr-1.5 text-xs text-white shadow-xl shadow-[#0b1f3a]/35 ring-1 ring-white/10 sm:flex">
      <span className="inline-flex items-center gap-1.5 font-medium text-white/70">
        <Filter size={13} className="text-white/60" />
        {t.filteringBy}
      </span>
      {search ? (
        <span className={CHIP_CLASS}>
          <Search size={11} className="shrink-0 text-white/60" />
          <span className="truncate">&ldquo;{search}&rdquo;</span>
        </span>
      ) : null}
      {activeFilters.map((filter) => (
        <span key={filter.key} className={CHIP_CLASS}>
          <span className="truncate">{filter.label}</span>
        </span>
      ))}
      <span aria-hidden className="mx-0.5 h-4 w-px bg-white/20" />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onClear}
        className="!h-7 !gap-1 !rounded-full !bg-white !px-3 !text-xs !font-semibold !text-[#154273] transition hover:!bg-[#ffecef] hover:!text-[#b72e3f]"
      >
        <X size={12} />
        {t.clearFilters}
      </Button>
    </div>
  );
}
