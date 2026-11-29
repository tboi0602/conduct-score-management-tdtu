"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Tooltip } from "@/components/ui/Tooltip";
import { sidebarLinkClass } from "@/components/admin/sidebar/sidebarClasses";

export function SidebarNavItem({
  href,
  label,
  icon,
  badge,
  pathname,
  collapsed,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  badge?: number;
  pathname: string;
  collapsed: boolean;
}) {
  const link = (
    <Link
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      aria-label={label}
      className={sidebarLinkClass(collapsed, pathname === href)}
    >
      {icon}
      {!collapsed ? <span className="min-w-0 flex-1 truncate">{label}</span> : null}
      {badge ? (
        <span
          className={`${collapsed ? "absolute right-1 top-1" : "ml-auto"} grid min-h-5 min-w-5 place-items-center rounded-full bg-[#b42332] px-1 text-[10px] font-bold text-white`}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
  return collapsed ? (
    <Tooltip label={label} side="right" className="w-full">
      {link}
    </Tooltip>
  ) : (
    <span className="block w-full">{link}</span>
  );
}
