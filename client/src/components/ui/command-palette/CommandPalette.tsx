"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Search, X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { CommandPaletteSection } from "@/components/ui/command-palette/CommandPaletteSection";
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
  CommandPaletteLabels,
} from "@/components/ui/command-palette/types";

export function CommandPalette({
  open,
  onClose,
  query,
  onQueryChange,
  groups,
  isSearching = false,
  onSelect,
  labels,
}: {
  open: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (value: string) => void;
  groups: CommandPaletteGroup[];
  isSearching?: boolean;
  onSelect: (item: CommandPaletteItem) => void;
  labels: CommandPaletteLabels;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const visibleGroups = useMemo(() => groups.filter((group) => group.items.length > 0), [groups]);
  const items = useMemo(() => visibleGroups.flatMap((group) => group.items), [visibleGroups]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open, items.length]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, open]);

  if (!open) return null;

  let offset = 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/30 p-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[72vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#dce4ef] bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#e5ecf5] px-4 py-3">
          <Search size={18} className="shrink-0 text-[#154a9b]" />
          <div className="min-w-0 flex-1">
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    items.length ? (prev - 1 + items.length) % items.length : 0,
                  );
                } else if (e.key === "Enter" && items[activeIndex]) {
                  e.preventDefault();
                  onSelect(items[activeIndex]);
                }
              }}
              placeholder={labels.placeholder}
              className="!w-full !border-0 !bg-transparent !px-0 !py-0 !text-sm !shadow-none focus:!ring-0"
            />
          </div>
          <IconButton
            label={labels.close}
            onClick={onClose}
            className="!h-7 !w-7 shrink-0 !rounded-md !border-transparent hover:!bg-[#eef4fc]"
          >
            <X size={16} className="text-[#4b607f]" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-2">
          {visibleGroups.map((group) => {
            const groupOffset = offset;
            offset += group.items.length;
            return (
              <CommandPaletteSection
                key={group.key}
                group={group}
                offset={groupOffset}
                activeIndex={activeIndex}
                onHover={setActiveIndex}
                onSelect={onSelect}
              />
            );
          })}
          {isSearching ? (
            <div className="flex items-center justify-center gap-2 py-4 text-sm text-[#6b7f9c]">
              <Loader2 size={14} className="animate-spin" />
              {labels.loading}
            </div>
          ) : null}
          {!isSearching && items.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6b7f9c]">{labels.empty}</div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
