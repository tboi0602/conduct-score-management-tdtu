"use client";

import { useState } from "react";
import { Columns3 } from "lucide-react";
import type { ColumnDef } from "@/hooks/ui/useColumns";

/** Button + dropdown to show or hide table columns. */
export function SheetToolbarColumnMenu<T>({
  columns,
  hiddenColumnKeys,
  onToggleColumn,
}: {
  columns: ColumnDef<T>[];
  hiddenColumnKeys: string[];
  onToggleColumn: (key: string) => void;
}) {
  const [colMenuOpen, setColMenuOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setColMenuOpen((prev) => !prev)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#cdd9e7] bg-white px-2.5 text-xs font-semibold text-[#263b58] hover:bg-[#f0f6fd]"
      >
        <Columns3 size={14} />
      </button>
      {colMenuOpen ? (
        <div className="absolute right-0 top-9 z-50 w-52 rounded-xl border border-[#dce4ef] bg-white p-2 shadow-lg">
          {columns.map((col) => (
            <label
              key={col.key}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#263b58] hover:bg-[#f3f6fa]"
            >
              <input
                type="checkbox"
                checked={!hiddenColumnKeys.includes(col.key)}
                onChange={() => onToggleColumn(col.key)}
                className="accent-[#154a9b]"
              />
              <span className="truncate">{col.title}</span>
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
