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
    <div className="flex h-8 shrink-0 items-center justify-between border-t border-[#e2e8f0] bg-[#f7f9fc] px-3 text-[11px] text-[#66758a]">
      <span>
        {pagination.total} {t.records} · {t.page} {pagination.page}/
        {Math.max(1, pagination.totalPages)}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="grid h-6 w-6 place-items-center rounded border border-[#d5dfeb] bg-white text-[#263b58] transition hover:bg-[#edf4fc] disabled:opacity-40"
        >
          <ChevronLeft size={13} />
        </button>
        <button
          type="button"
          disabled={pagination.page >= Math.max(1, pagination.totalPages)}
          onClick={() => onPageChange(pagination.page + 1)}
          className="grid h-6 w-6 place-items-center rounded border border-[#d5dfeb] bg-white text-[#263b58] transition hover:bg-[#edf4fc] disabled:opacity-40"
        >
          <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
}
