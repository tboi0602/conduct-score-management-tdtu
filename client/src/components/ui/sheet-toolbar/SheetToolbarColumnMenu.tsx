"use client";

import { useState } from "react";
import { Columns3 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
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
  const { t } = useAdminTranslations();
  const [colMenuOpen, setColMenuOpen] = useState(false);
  return (
    <div className="relative">
      <IconButton
        label={t.columns}
        tooltipSide="bottom"
        onClick={() => setColMenuOpen((prev) => !prev)}
      >
        <Columns3 size={14} />
      </IconButton>
      {colMenuOpen ? (
        <div className="absolute right-0 top-9 z-50 w-52 rounded-xl border border-[#dce4ef] bg-white p-2 shadow-lg">
          <div className="mb-1 border-b border-[#edf1f5] pb-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={hiddenColumnKeys.length === 0}
              onClick={() => hiddenColumnKeys.forEach((key) => onToggleColumn(key))}
              className="w-full justify-start text-xs text-[#154a9b]"
            >
              {t.showAllColumns}
            </Button>
          </div>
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
