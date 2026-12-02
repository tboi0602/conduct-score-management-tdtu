"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { PaginationMeta } from "@/types/admin";

export function SheetTablePagination({
  pagination,
  onPageChange,
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  const { t } = useAdminTranslations();
  return (
    <div className="flex h-11 shrink-0 items-center justify-between border-t border-slate-200/80 bg-white px-4 text-xs text-slate-500">
      <span>
        {pagination.total} {t.records} · {t.page} {pagination.page}/
        {Math.max(1, pagination.totalPages)}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="grid h-7 w-7 place-items-center rounded-full text-slate-600 transition hover:bg-[#e8eefa] hover:text-[#154a9b] disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronLeft size={13} />
        </button>
        <button
          type="button"
          disabled={pagination.page >= Math.max(1, pagination.totalPages)}
          onClick={() => onPageChange(pagination.page + 1)}
          className="grid h-7 w-7 place-items-center rounded-full text-slate-600 transition hover:bg-[#e8eefa] hover:text-[#154a9b] disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
