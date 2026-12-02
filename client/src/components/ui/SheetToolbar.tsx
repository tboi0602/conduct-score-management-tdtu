"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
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
  collapsibleFiltersOnMobile?: boolean;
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
  collapsibleFiltersOnMobile = false,
}: SheetToolbarProps<T>) {
  const { t } = useAdminTranslations();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const mobileFiltersId = useId();
  const { scrollRef, canScrollLeft, canScrollRight, updateScrollButtons, scrollByAmount } =
    useHorizontalScrollButtons(filters, search);

  const trimmedSearch = search?.trim() ?? "";
  const hasActiveFilters = Boolean(trimmedSearch || activeFilters.length > 0);
  const desktopOnly = collapsibleFiltersOnMobile ? "max-md:hidden" : "";
  const mobileContents = collapsibleFiltersOnMobile ? "max-md:contents" : "";
  const handleClear = () => {
    if (onClearFilters) onClearFilters();
    else onSearchChange?.("");
  };

  return (
    <div className="bg-[#f7f9fc] px-3 py-2">
      <div
        className={`flex items-center justify-between gap-2 ${collapsibleFiltersOnMobile ? "max-md:flex-wrap" : ""}`}
      >
        <div className={`flex min-w-0 flex-1 items-center gap-1 ${mobileContents}`}>
          {canScrollLeft ? (
            <div className={desktopOnly}>
              <IconButton
                label={t.previous}
                onClick={() => scrollByAmount(-220)}
                className="!h-8 !w-7 shrink-0 !rounded-lg"
              >
                <ChevronLeft size={14} />
              </IconButton>
            </div>
          ) : null}
          <div
            ref={scrollRef}
            onScroll={updateScrollButtons}
            className={`no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${mobileContents}`}
          >
            {onSearchChange ? (
              <div
                className={`relative shrink-0 ${compactSearch ? "w-40 sm:w-44" : "w-64"} ${collapsibleFiltersOnMobile ? "max-md:w-full" : ""}`}
              >
                <Input
                  value={search ?? ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  prefixIcon={<Search size={14} />}
                  className={`!h-9 text-sm ${search ? "pr-9" : ""}`}
                />
                {search ? (
                  <div className="absolute inset-y-0 right-1 flex items-center">
                    <IconButton
                      label={t.clearFilter}
                      onClick={() => onSearchChange("")}
                      className="!h-7 !w-7 !border-0"
                    >
                      <X size={13} />
                    </IconButton>
                  </div>
                ) : null}
              </div>
            ) : null}
            {collapsibleFiltersOnMobile ? (
              <Button
                size="sm"
                variant="secondary"
                className="md:hidden"
                aria-expanded={mobileFiltersOpen}
                aria-controls={mobileFiltersId}
                onClick={() => setMobileFiltersOpen((open) => !open)}
              >
                <Filter size={14} />
                {t.filters}
                {activeFilters.length > 0 ? <span>({activeFilters.length})</span> : null}
              </Button>
            ) : null}
            <div
              id={collapsibleFiltersOnMobile ? mobileFiltersId : undefined}
              className={
                collapsibleFiltersOnMobile
                  ? `order-last w-full min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2 md:contents ${mobileFiltersOpen ? "grid" : "hidden"}`
                  : "contents"
              }
            >
              {columns?.map((col) =>
                col.filter ? (
                  <CustomSelect
                    key={col.key}
                    value={col.filter.value}
                    onChange={col.filter.onChange}
                    options={col.filter.options}
                    placeholder={col.title}
                    searchable
                    className={`w-44 shrink-0 [&>button]:h-9 [&>button]:rounded-lg [&>button]:text-sm ${collapsibleFiltersOnMobile ? "max-md:w-full" : ""}`}
                  />
                ) : null,
              )}
              {filters}
              {collapsibleFiltersOnMobile && hasActiveFilters ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="justify-self-start md:hidden"
                  onClick={handleClear}
                >
                  {t.clearFilters}
                </Button>
              ) : null}
            </div>
          </div>
          {canScrollRight ? (
            <div className={desktopOnly}>
              <IconButton
                label={t.next}
                onClick={() => scrollByAmount(220)}
                className="!h-8 !w-8 shrink-0 !rounded-lg"
                tooltipSide="bottom"
              >
                <ChevronRight size={14} />
              </IconButton>
            </div>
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
          <div className={desktopOnly}>
            <SheetToolbarActiveFilters
              search={trimmedSearch}
              activeFilters={activeFilters}
              onClear={handleClear}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
