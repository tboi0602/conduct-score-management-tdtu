"use client";

import { useMemo } from "react";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { permissionGroupLabels } from "@/i18n/admin-messages";

export interface AdminSearchPage {
  href: string;
  label: string;
  permissions: string[];
}

/** Admin screens the global search can jump to, filtered by the actor's permissions. */
export function useAdminSearchPages() {
  const { can } = useAdminAccess();
  const { t, locale } = useAdminTranslations();

  return useMemo<AdminSearchPage[]>(
    () =>
      [
        { href: "/admin/dashboard", label: t.dashboard, permissions: ["dashboard.read"] },
        { href: "/admin/events", label: t.navEvents, permissions: ["event.read"] },
        { href: "/admin/criteria", label: t.navCriteria, permissions: ["criteria.read"] },
        { href: "/admin/semesters", label: t.navSemesters, permissions: ["semester.read"] },
        {
          href: "/admin/academic/faculties",
          label: t.navFaculties,
          permissions: ["academic.read"],
        },
        { href: "/admin/academic/majors", label: t.navMajors, permissions: ["academic.read"] },
        { href: "/admin/academic/classes", label: t.navClasses, permissions: ["academic.read"] },
        {
          href: "/admin/organizers",
          label: t.navOrganizers,
          permissions: ["organizer.read", "academic.read"],
        },
        { href: "/admin/attendance", label: t.attendance, permissions: ["attendance.read"] },
        {
          href: "/admin/conduct-scores",
          label: permissionGroupLabels[locale]["conduct-score"],
          permissions: ["conduct-score.read"],
        },
        {
          href: "/admin/score-gaps",
          label: t.navScoreGaps,
          permissions: ["conduct-score.read"],
        },
        { href: "/admin/faculty-kpi", label: t.navFacultyKpi, permissions: ["dashboard.read"] },
        {
          href: "/admin/appeals",
          label: t.navAppeals,
          permissions: ["appeal.read"],
        },
        {
          href: "/admin/reports",
          label: t.navReports,
          permissions: ["report.read", "conduct-score.read"],
        },
        {
          href: "/admin/users/students",
          label: t.navStudents,
          permissions: ["student.read", "user.read"],
        },
        {
          href: "/admin/users/staff",
          label: t.navStaff,
          permissions: ["faculty-staff.read", "user.read"],
        },
        { href: "/admin/roles", label: t.roles, permissions: ["role.read"] },
        { href: "/admin/permissions", label: t.permissions, permissions: ["permission.read"] },
      ].filter((item) => item.permissions.some((permission) => can(permission))),
    [can, locale, t],
  );
}
