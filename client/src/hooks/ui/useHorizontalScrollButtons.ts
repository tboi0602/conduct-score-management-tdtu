"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** Tracks whether a horizontally scrolling strip can scroll left/right, for arrow buttons. */
export function useHorizontalScrollButtons(filters: ReactNode, search: string | undefined) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = scrollRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateScrollButtons);
    observer.observe(el);
    return () => observer.disconnect();
  }, [filters, search, updateScrollButtons]);

  const scrollByAmount = (amount: number) => {
    scrollRef.current?.scrollBy({ left: amount, behavior: "smooth" });
  };

  return { scrollRef, canScrollLeft, canScrollRight, updateScrollButtons, scrollByAmount };
}
