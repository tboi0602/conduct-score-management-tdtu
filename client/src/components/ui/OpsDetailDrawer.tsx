"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, Minimize2, X } from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";

export type DrawerMode = "view" | "create" | "edit";

export interface OpsDetailDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  mode?: DrawerMode;
  storageKey?: string;
  defaultWidth?: number;
  minWidth?: number;
  footer?: ReactNode;
  flush?: boolean;
  fullWidthOnMobile?: boolean;
  /** Larger, darker subtitle when it identifies the record being viewed. */
  prominentSubtitle?: boolean;
  children: ReactNode;
}

const TRANSITION_MS = 260;

type DrawerContent = Pick<OpsDetailDrawerProps, "title" | "subtitle" | "footer" | "children">;

export function OpsDetailDrawer({
  open,
  onClose,
  title,
  subtitle,
  storageKey = "ops.drawer.width",
  defaultWidth = 480,
  minWidth = 360,
  footer,
  flush = false,
  fullWidthOnMobile = false,
  prominentSubtitle = false,
  children,
}: OpsDetailDrawerProps) {
  const { t } = useAdminTranslations();
  const [width, setWidth] = useState(defaultWidth);
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rendered, setRendered] = useState(open);
  const [shown, setShown] = useState(false);
  const draggingRef = useRef(false);
  const lastContent = useRef<DrawerContent>({ title, subtitle, footer, children });

  // Keep the last open content so the panel still shows it while sliding out.
  if (open) lastContent.current = { title, subtitle, footer, children };
  const content = open ? { title, subtitle, footer, children } : lastContent.current;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= minWidth) {
          setWidth(parsed);
        }
      }
    } catch {
      // Ignore storage errors.
    }
  }, [storageKey, minWidth]);

  useEffect(() => {
    if (open) {
      setRendered(true);
      const frame = window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => setShown(true)),
      );
      return () => window.cancelAnimationFrame(frame);
    }
    setShown(false);
    setExpanded(false);
    const timer = window.setTimeout(() => setRendered(false), TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      const maxW = Math.floor(window.innerWidth * 0.55);
      const next = Math.min(maxW, Math.max(minWidth, window.innerWidth - e.clientX));
      setWidth(next);
    };
    const onMouseUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      try {
        window.localStorage.setItem(storageKey, String(width));
      } catch {
        // Ignore storage errors.
      }
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [minWidth, storageKey, width]);

  if (!rendered) return null;

  const targetWidth = expanded ? "100%" : `min(${width}px, 55vw)`;

  return (
    <aside
      aria-hidden={!open}
      style={{
        width: shown ? targetWidth : 0,
        transitionDuration: dragging ? "0ms" : `${TRANSITION_MS}ms`,
      }}
      className={`relative h-full shrink-0 overflow-hidden border-l border-[#dce4ef] bg-white transition-[width] ease-[cubic-bezier(.22,1,.36,1)] ${
        fullWidthOnMobile ? "max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:z-10" : ""
      } ${fullWidthOnMobile && shown ? "max-lg:!w-full" : ""}`}
    >
      <div
        style={{ minWidth: expanded ? undefined : `min(${width}px, 55vw)` }}
        className="relative flex h-full w-full flex-col"
      >
        {expanded ? null : (
          <div
            onMouseDown={() => {
              draggingRef.current = true;
              setDragging(true);
              document.body.style.cursor = "col-resize";
              document.body.style.userSelect = "none";
            }}
            className={`group absolute bottom-0 left-0 top-0 z-10 flex w-2 cursor-col-resize items-center justify-center transition-colors hover:bg-[#154a9b]/10 ${
              fullWidthOnMobile ? "max-lg:hidden" : ""
            }`}
          >
            <span className="h-16 w-1 rounded-full bg-[#154273]/70 transition group-hover:bg-[#154273]" />
          </div>
        )}
        <header className="flex items-start justify-between gap-3 border-b border-[#e2e8f0] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-[#102a50]">{content.title}</h2>
            {content.subtitle ? (
              <p
                className={`mt-0.5 truncate ${prominentSubtitle ? "text-sm font-semibold text-[#334a6b]" : "text-xs text-[#68788d]"}`}
              >
                {content.subtitle}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Tooltip label={expanded ? t.collapsePanel : t.expandPanel} side="bottom">
              <button
                type="button"
                aria-label={expanded ? t.collapsePanel : t.expandPanel}
                aria-pressed={expanded}
                onClick={() => setExpanded((current) => !current)}
                className="rounded-lg p-1.5 text-[#68788d] transition hover:bg-[#f3f6fa] hover:text-[#102a50]"
              >
                {expanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
            </Tooltip>
            <button
              type="button"
              aria-label={t.close}
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#68788d] transition hover:bg-[#f3f6fa] hover:text-[#102a50]"
            >
              <X size={18} />
            </button>
          </div>
        </header>
        <div
          className={
            flush
              ? "flex min-h-0 flex-1 flex-col overflow-hidden"
              : "min-h-0 flex-1 overflow-y-auto px-5 py-4"
          }
        >
          {content.children}
        </div>
        {content.footer ? (
          <footer className="flex items-center justify-end gap-2 border-t border-[#e2e8f0] bg-[#f7f9fc] px-5 py-3">
            {content.footer}
          </footer>
        ) : null}
      </div>
    </aside>
  );
}
