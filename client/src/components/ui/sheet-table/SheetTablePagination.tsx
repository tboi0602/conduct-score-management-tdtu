"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { PaginationMeta } from "@/types/admin";

export function SheetTablePagination({
  pagination,
  onPageChange,
  disabled = false,
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  const { t } = useAdminTranslations();
  return (
    <div className="flex h-11 shrink-0 items-center justify-between border-t border-slate-200/80 bg-white px-4 text-xs text-slate-500">
      <span>
        {pagination.total} {t.records} · {t.page} {pagination.page}/
        {Math.max(1, pagination.totalPages)}
      </span>
      <div className="flex items-center gap-1">
        <IconButton
          label={t.previous}
          disabled={disabled || pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="h-7 w-7 rounded-full"
        >
          <ChevronLeft size={13} />
        </IconButton>
        <IconButton
          label={t.next}
          disabled={disabled || pagination.page >= Math.max(1, pagination.totalPages)}
          onClick={() => onPageChange(pagination.page + 1)}
          className="h-7 w-7 rounded-full"
        >
          <ChevronRight size={13} />
        </IconButton>
      </div>
    </div>
  );
}
