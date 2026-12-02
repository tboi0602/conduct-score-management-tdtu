"use client";

import { useEffect, useRef, useState } from "react";

export interface SheetTableSelection {
  start: { r: number; c: number };
  end: { r: number; c: number };
}

/** Drag-to-select cells in a SheetTable and copy them with Ctrl/Cmd + C as TSV. */
export function useSheetTableSelection() {
  const [selection, setSelection] = useState<SheetTableSelection | null>(null);
  const draggingRef = useRef(false);
  const tableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    const onMouseUp = () => {
      draggingRef.current = false;
    };
    const onMouseDown = (event: MouseEvent) => {
      if (tableRef.current && !tableRef.current.contains(event.target as Node)) {
        setSelection(null);
        draggingRef.current = false;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest("input, textarea, [contenteditable='true']")
      )
        return;
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "c" &&
        selection &&
        tableRef.current
      ) {
        const minR = Math.min(selection.start.r, selection.end.r);
        const maxR = Math.max(selection.start.r, selection.end.r);
        const minC = Math.min(selection.start.c, selection.end.c);
        const maxC = Math.max(selection.start.c, selection.end.c);
        const lines: string[] = [];
        for (let r = minR; r <= maxR; r += 1) {
          const cells: string[] = [];
          for (let c = minC; c <= maxC; c += 1) {
            const el = tableRef.current.querySelector<HTMLTableCellElement>(
              `td[data-r="${r}"][data-c="${c}"]`,
            );
            cells.push((el?.innerText ?? "").trim());
          }
          lines.push(cells.join("\t"));
        }
        void navigator.clipboard?.writeText(lines.join("\n"));
      }
    };
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selection]);

  return { selection, setSelection, draggingRef, tableRef };
}
