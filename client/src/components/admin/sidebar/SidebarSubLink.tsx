"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { sidebarSubLinkClass } from "@/components/admin/sidebar/sidebarClasses";

export function SidebarSubLink({
  href,
  label,
  icon,
  pathname,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  pathname: string;
}) {
  return (
    <Link href={href} className={sidebarSubLinkClass(pathname === href)}>
      {icon}
      {label}
    </Link>
  );
}
