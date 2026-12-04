"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { sidebarSubLinkClass } from "@/components/admin/sidebar/sidebarClasses";

export function SidebarSubLink({
  href,
  label,
  icon,
  pathname,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  pathname: string;
  /** Overrides the exact-path match, e.g. for links that differ only by query. */
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={sidebarSubLinkClass(active ?? pathname === href)}
    >
      {icon}
      {label}
    </Link>
  );
}
