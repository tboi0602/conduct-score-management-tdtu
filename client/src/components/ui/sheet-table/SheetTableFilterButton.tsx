"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ColumnFilterConfig } from "@/hooks/ui/useColumns";

// Keep in sync with the menu's w-[220px] class.
const FILTER_MENU_WIDTH = 220;

function measureFilterMenu(anchor: HTMLElement | null) {
  const rect = anchor?.getBoundingClientRect();
  if (!rect) return null;
  const left = Math.min(rect.left, window.innerWidth - FILTER_MENU_WIDTH - 12);
  return { top: rect.bottom + 6, left: Math.max(12, left) };
}

export function SheetTableFilterButton({
  filter,
  clearLabel,
}: {
  filter: ColumnFilterConfig;
  clearLabel: string;
}) {
  const [open, setOpen] = useState(false);
  // null until measured, so the menu is never painted at the viewport's top-left corner.
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const active = Boolean(filter.value);

  // Layout effect: re-measure before paint, so the menu never shows at a stale position.
  useLayoutEffect(() => {
    if (!open) return;

    function updatePosition() {
      const next = measureFilterMenu(btnRef.current);
      if (next) setCoords(next);
    }

    updatePosition();

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (!btnRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  return (
    <>
      <span ref={btnRef} className="inline-flex">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            if (!open) setCoords(measureFilterMenu(btnRef.current));
            setOpen(!open);
          }}
          className={`!h-5 !w-5 !min-w-0 !rounded !p-0 ${
            active || open
              ? "!bg-[#e3eefc] !text-[#154a9b]"
              : "!text-[#6b7f9c] hover:!bg-[#e8eff8] hover:!text-[#154a9b]"
          }`}
        >
          <Filter size={12} />
        </Button>
      </span>

      {open && coords
        ? createPortal(
            <div
              ref={menuRef}
              style={{ top: coords.top, left: coords.left }}
              className="fixed z-50 w-[220px] rounded-lg border border-[#d6e1f0] bg-white p-1.5 text-left normal-case tracking-normal shadow-xl shadow-[#154a9b]/15"
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!active}
                onClick={() => {
                  filter.onChange("");
                  setOpen(false);
                }}
                className={`mb-1 !h-7 !w-full !justify-start !rounded !px-2 !text-left !text-xs !font-medium ${
                  active ? "!text-[#154a9b] hover:!bg-[#eef4fc]" : "!text-[#94a3b8]"
                }`}
              >
                {clearLabel}
              </Button>
              <div className="max-h-56 overflow-y-auto border-t border-[#edf2f7] pt-1">
                {filter.options.map((option) => {
                  const checked = filter.value === option.value;
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        filter.onChange(checked ? "" : option.value);
                        setOpen(false);
                      }}
                      className={`!flex !h-7 !w-full !items-center !justify-start !gap-2 !rounded !px-2 !text-left !text-xs ${
                        checked
                          ? "!bg-[#eef4fc] !font-semibold !text-[#154a9b]"
                          : "!font-normal !text-[#334155] hover:!bg-[#f5f8fc]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        readOnly
                        tabIndex={-1}
                        className="h-3.5 w-3.5 rounded border-[#cbd5e1] accent-[#154a9b]"
                      />
                      <span className="truncate">{option.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
