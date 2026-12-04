"use client";

import { useEffect, useRef, useState } from "react";

// Below this the 13px table text is no longer readable, so the table scrolls sideways instead.
const MIN_ZOOM = 0.7;

/** Ctrl/Cmd + wheel and Ctrl/Cmd + (+, -, 0) zoom for a SheetTable scroll area. */
export function useSheetTableZoom(fitOnMobile = false) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const [zoom, setZoom] = useState(1);
  const fittedZoom = useRef(1);
  const manualZoom = useRef(false);

  // Refit when the viewport rotates or resizes and when the rows change, until the user zooms.
  useEffect(() => {
    const container = scrollRef.current;
    const table = container?.querySelector("table");
    if (!fitOnMobile || !container || !table) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const fit = () => {
      let fitted = 1;
      if (mobile.matches && container.clientWidth) {
        const applied = table.style.getPropertyValue("zoom");
        table.style.setProperty("zoom", "1");
        const naturalWidth = table.scrollWidth;
        table.style.setProperty("zoom", applied);
        if (naturalWidth) {
          fitted = Math.max(MIN_ZOOM, Math.min(1, container.clientWidth / naturalWidth));
        }
      }
      fittedZoom.current = fitted;
      if (!manualZoom.current) setZoom(fitted);
    };
    fit();
    const resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(container);
    const mutationObserver = new MutationObserver(fit);
    mutationObserver.observe(table, { childList: true, characterData: true, subtree: true });
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [fitOnMobile]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      manualZoom.current = true;
      setZoom((prev) => {
        const next = Math.round((prev + (e.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10;
        return Math.min(1.6, Math.max(MIN_ZOOM, next));
      });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((!e.ctrlKey && !e.metaKey) || !hoveredRef.current) return;
      if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") {
        e.preventDefault();
        manualZoom.current = true;
        setZoom((prev) => Math.min(1.6, Math.round((prev + 0.1) * 10) / 10));
      } else if (e.key === "-" || e.code === "NumpadSubtract") {
        e.preventDefault();
        manualZoom.current = true;
        setZoom((prev) => Math.max(MIN_ZOOM, Math.round((prev - 0.1) * 10) / 10));
      } else if (e.key === "0" || e.code === "Numpad0") {
        e.preventDefault();
        manualZoom.current = false;
        setZoom(fittedZoom.current);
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
