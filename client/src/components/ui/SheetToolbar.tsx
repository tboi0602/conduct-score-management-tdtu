"use client";

import { type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { SheetToolbarActiveFilters } from "@/components/ui/sheet-toolbar/SheetToolbarActiveFilters";
import { SheetToolbarColumnMenu } from "@/components/ui/sheet-toolbar/SheetToolbarColumnMenu";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { useHorizontalScrollButtons } from "@/hooks/ui/useHorizontalScrollButtons";

export interface SheetToolbarProps<T> {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  compactSearch?: boolean;
  filters?: ReactNode;
  activeFilters?: Array<{ key: string; label: string }>;
  onClearFilters?: () => void;
  actions?: ReactNode;
  columns?: ColumnDef<T>[];
  hiddenColumnKeys?: string[];
  onToggleColumn?: (key: string) => void;
}

export function SheetToolbar<T>({
  search,
  onSearchChange,
  searchPlaceholder = "...",
  compactSearch = false,
  filters,
  activeFilters = [],
  onClearFilters,
  actions,
  columns,
  hiddenColumnKeys = [],
  onToggleColumn,
}: SheetToolbarProps<T>) {
  const { t } = useAdminTranslations();
  const { scrollRef, canScrollLeft, canScrollRight, updateScrollButtons, scrollByAmount } =
    useHorizontalScrollButtons(filters, search);

  const trimmedSearch = search?.trim() ?? "";
  const hasActiveFilters = Boolean(trimmedSearch || activeFilters.length > 0);
  const handleClear = () => {
    if (onClearFilters) onClearFilters();
    else onSearchChange?.("");
  };

  return (
    <div className="bg-[#f7f9fc] px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {canScrollLeft ? (
            <IconButton
              label={t.previous}
              onClick={() => scrollByAmount(-220)}
              className="!h-8 !w-7 shrink-0 !rounded-lg"
            >
              <ChevronLeft size={14} />
            </IconButton>
          ) : null}
          <div
            ref={scrollRef}
            onScroll={updateScrollButtons}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {onSearchChange ? (
              <div className={`relative shrink-0 ${compactSearch ? "w-40 sm:w-44" : "w-64"}`}>
                <Input
                  value={search ?? ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  prefixIcon={<Search size={14} />}
                  className="!h-9 text-sm"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#68788d] hover:text-[#102a50]"
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>
            ) : null}
            {columns?.map((col) =>
              col.filter ? (
                <CustomSelect
                  key={col.key}
                  value={col.filter.value}
                  onChange={col.filter.onChange}
                  options={col.filter.options}
                  placeholder={col.title}
                  searchable
                  className="w-44 shrink-0 [&>button]:h-9 [&>button]:rounded-lg [&>button]:text-sm"
                />
              ) : null,
            )}
            {filters}
          </div>
          {canScrollRight ? (
            <IconButton
              label={t.next}
              onClick={() => scrollByAmount(220)}
              className="!h-8 !w-8 shrink-0 !rounded-lg"
              tooltipSide="bottom"
            >
              <ChevronRight size={14} />
            </IconButton>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {columns && onToggleColumn ? (
            <SheetToolbarColumnMenu
              columns={columns}
              hiddenColumnKeys={hiddenColumnKeys}
              onToggleColumn={onToggleColumn}
            />
          ) : null}
          {actions}
        </div>
        {hasActiveFilters ? (
          <SheetToolbarActiveFilters
            search={trimmedSearch}
            activeFilters={activeFilters}
            onClear={handleClear}
          />
        ) : null}
      </div>
    </div>
  );
}
