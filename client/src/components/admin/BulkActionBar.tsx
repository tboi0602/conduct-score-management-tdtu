"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";

export function BulkActionBar({
  count,
  onClear,
  hasActiveFilters = false,
  children,
}: {
  count: number;
  onClear: () => void;
  hasActiveFilters?: boolean;
  children: ReactNode;
}) {
  const { t } = useAdminTranslations();
  if (count === 0) return null;
  return (
    <div
      className={`fixed left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2 overflow-hidden whitespace-nowrap rounded-full border border-[#bed0e6] bg-[#f2f7fd]/95 px-2.5 py-1 text-[11px] shadow-md backdrop-blur-sm transition-all ${
        hasActiveFilters ? "bottom-10 sm:bottom-16" : "bottom-10"
      }`}
    >
      <div className="flex items-center gap-2 text-sm font-bold text-[#154a9b]">
        <span>{t.selectedCount.replace("{count}", String(count))}</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="text-xs text-[#52647d]"
        >
          <X size={14} /> {t.clearSelection}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
