"use client";

import { useEffect, useRef, useState } from "react";

/** Ctrl/Cmd + wheel and Ctrl/Cmd + (+, -, 0) zoom for a SheetTable scroll area. */
export function useSheetTableZoom(fitOnMobile = false) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const [zoom, setZoom] = useState(1);
  const initialZoom = useRef(1);
  const minimumZoom = useRef(0.7);

  useEffect(() => {
    if (!fitOnMobile || !window.matchMedia("(max-width: 767px)").matches) return;
    const container = scrollRef.current;
    const table = container?.querySelector("table");
    if (!container || !table || !container.clientWidth || !table.scrollWidth) return;
    const fitted = Math.min(1, container.clientWidth / table.scrollWidth);
    initialZoom.current = fitted;
    minimumZoom.current = Math.min(0.7, fitted);
    setZoom(fitted);
  }, [fitOnMobile]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((prev) => {
        const next = Math.round((prev + (e.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10;
        return Math.min(1.6, Math.max(minimumZoom.current, next));
      });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((!e.ctrlKey && !e.metaKey) || !hoveredRef.current) return;
      if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") {
        e.preventDefault();
        setZoom((prev) => Math.min(1.6, Math.round((prev + 0.1) * 10) / 10));
      } else if (e.key === "-" || e.code === "NumpadSubtract") {
        e.preventDefault();
        setZoom((prev) => Math.max(minimumZoom.current, Math.round((prev - 0.1) * 10) / 10));
      } else if (e.key === "0" || e.code === "Numpad0") {
        e.preventDefault();
        setZoom(initialZoom.current);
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
