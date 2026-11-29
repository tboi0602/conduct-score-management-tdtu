"use client";

import { useEffect, useRef, useState } from "react";

/** Ctrl/Cmd + wheel and Ctrl/Cmd + (+, -, 0) zoom for a SheetTable scroll area. */
export function useSheetTableZoom() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((prev) => {
        const next = Math.round((prev + (e.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10;
        return Math.min(1.6, Math.max(0.7, next));
      });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((!e.ctrlKey && !e.metaKey) || !hoveredRef.current) return;
      if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") {
        e.preventDefault();
        setZoom((prev) => Math.min(1.6, Math.round((prev + 0.1) * 10) / 10));
      } else if (e.key === "-" || e.code === "NumpadSubtract") {
        e.preventDefault();
        setZoom((prev) => Math.max(0.7, Math.round((prev - 0.1) * 10) / 10));
      } else if (e.key === "0" || e.code === "Numpad0") {
        e.preventDefault();
        setZoom(1);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return { zoom, scrollRef, hoveredRef };
}
