"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import { sidebarGroupClass } from "@/components/admin/sidebar/sidebarClasses";

/** Collapsible sidebar group; shows only its icon (with a tooltip) when the sidebar is collapsed. */
export function SidebarGroup({
  collapsed,
  label,
  icon,
  active,
  open,
  onToggle,
  onExpand,
  collapsedClassName,
  children,
}: {
  collapsed: boolean;
  label: string;
  icon: ReactNode;
  active: boolean;
  open: boolean;
  onToggle: () => void;
  /** Called from the collapsed icon: expands the sidebar and opens this group. */
  onExpand: () => void;
  collapsedClassName?: string;
  children: ReactNode;
}) {
  if (collapsed) {
    return (
      <Tooltip label={label} side="right" className="w-full">
        <button
          type="button"
          onClick={onExpand}
          className={collapsedClassName ?? sidebarGroupClass(collapsed, active)}
        >
          {icon}
        </button>
      </Tooltip>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`${sidebarGroupClass(collapsed, active)} w-full justify-between`}
      >
        <span className="flex items-center gap-3">
          {icon}
          <span>{label}</span>
        </span>
        <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="ml-5 min-h-0 space-y-1 border-l border-white/25 pl-2.5 pt-1">
          {children}
        </div>
      </div>
    </div>
  );
}
