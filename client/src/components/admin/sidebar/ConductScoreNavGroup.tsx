"use client";

import { Award, BarChart3, FileText, ListChecks, Target, Users } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { SidebarGroup } from "@/components/admin/sidebar/SidebarGroup";
import { SidebarSubLink } from "@/components/admin/sidebar/SidebarSubLink";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";

const LIST_PATH = "/admin/conduct-scores";
const GAPS_PATH = "/admin/score-gaps";
const REPORTS_PATH = "/admin/reports";

/** Sidebar group for conduct scores; the score-gap views are told apart by their `tab` query. */
export function ConductScoreNavGroup({
  pathname,
  collapsed,
  onExpandSidebar,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onExpandSidebar: () => void;
  onNavigate: () => void;
}) {
  const { t } = useAdminTranslations();
  const { can } = useAdminAccess();
  const tab = useSearchParams().get("tab") ?? "matrix";
  const [open, setOpen] = useState(true);
  const canReadScores = can("conduct-score.read");
  const canReadReports = can("dashboard.read");
  if (!canReadScores && !canReadReports) return null;

  const onList = pathname.startsWith(LIST_PATH);
  const onGaps = pathname === GAPS_PATH;
  const gapViews = [
    { tab: "matrix", href: GAPS_PATH, label: t.navStatistics, icon: <BarChart3 size={16} /> },
    {
      tab: "demand",
      href: `${GAPS_PATH}?tab=demand`,
      label: t.navDemand,
      icon: <Target size={16} />,
    },
    {
      tab: "groups",
      href: `${GAPS_PATH}?tab=groups`,
      label: t.navStudentGroups,
      icon: <Users size={16} />,
    },
  ];

  return (
    <SidebarGroup
      collapsed={collapsed}
      label={t.navConductScores}
      icon={<Award size={18} />}
      active={onList || onGaps || pathname === REPORTS_PATH}
      open={open}
      onToggle={() => setOpen((value) => !value)}
      onExpand={() => {
        onExpandSidebar();
        setOpen(true);
      }}
    >
      {canReadScores ? (
        <>
          <SidebarSubLink
            href={LIST_PATH}
            label={t.navConductScoreList}
            icon={<ListChecks size={16} />}
            pathname={pathname}
            active={onList}
            onClick={onNavigate}
          />
          {gapViews.map((view) => (
            <SidebarSubLink
              key={view.tab}
              href={view.href}
              label={view.label}
              icon={view.icon}
              pathname={pathname}
              active={onGaps && tab === view.tab}
              onClick={onNavigate}
            />
          ))}
        </>
      ) : null}
      {canReadReports ? (
        <SidebarSubLink
          href={REPORTS_PATH}
          label={t.navReports}
          icon={<FileText size={16} />}
          pathname={pathname}
          onClick={onNavigate}
        />
      ) : null}
    </SidebarGroup>
  );
}
