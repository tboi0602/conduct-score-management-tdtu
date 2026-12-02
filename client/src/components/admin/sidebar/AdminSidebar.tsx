"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarRange,
  FileText,
  Gauge,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  MessageSquareWarning,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  ScanLine,
  School,
  ShieldCheck,
  Target,
  UserRoundCog,
  Users,
} from "lucide-react";
import { GlobalSearch } from "@/components/admin/GlobalSearch";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { SidebarFooter } from "@/components/admin/sidebar/SidebarFooter";
import { SidebarGroup } from "@/components/admin/sidebar/SidebarGroup";
import { SidebarNavItem } from "@/components/admin/sidebar/SidebarNavItem";
import { SidebarSubLink } from "@/components/admin/sidebar/SidebarSubLink";
import { sidebarLinkClass } from "@/components/admin/sidebar/sidebarClasses";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import type { useWorkspaceSwitch } from "@/hooks/auth/useWorkspaceSwitch";
import type { useAdminSidebar } from "@/hooks/layout/useAdminSidebar";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { AuthUser } from "@/types/auth";

export function AdminSidebar({
  state,
  user,
  usersOpen,
  setUsersOpen,
  workspace,
  pendingAppealsCount,
}: {
  state: ReturnType<typeof useAdminSidebar>;
  user: AuthUser;
  usersOpen: boolean;
  setUsersOpen: (value: boolean | ((value: boolean) => boolean)) => void;
  workspace: ReturnType<typeof useWorkspaceSwitch>;
  pendingAppealsCount?: number;
}) {
  const {
    pathname,
    collapsed,
    authorizationOpen,
    academicOpen,
    eventOpen,
    setCollapsed,
    setAuthorizationOpen,
    setAcademicOpen,
    setEventOpen,
    toggleCollapsed,
    signOut,
  } = state;
  const { t } = useAdminTranslations();
  const { can, profile } = useAdminAccess();
  const academicLabels = {
    group: t.navAcademicGroup,
    faculties: t.navFaculties,
    majors: t.navMajors,
    classes: t.navClasses,
    organizers: t.navOrganizers,
  };
  const eventLabels = {
    group: t.navEventGroup,
    events: t.navEvents,
    criteria: t.navCriteria,
    semesters: t.navSemesters,
    attendance: t.navAttendance,
  };
  const canManageAcademicCatalog =
    can("academic.create") || can("academic.update") || can("academic.delete");
  const canManageClasses = can("academic.class.create") || can("academic.class.update");
  const canManageOrganizers =
    can("organizer.create") || can("organizer.update") || can("organizer.delete");
  const showAcademicGroup = canManageAcademicCatalog || canManageClasses || canManageOrganizers;
  const conductScoreLabel = t.navConductScores;
  const eventGroupActive =
    pathname.startsWith("/admin/events") ||
    pathname === "/admin/criteria" ||
    pathname === "/admin/semesters";
  const academicGroupActive =
    pathname.startsWith("/admin/academic") || pathname === "/admin/organizers";
  const authorizationGroupActive =
    pathname.startsWith("/admin/roles") || pathname.startsWith("/admin/permissions");

  return (
    <aside
      onWheel={(event) => {
        // React events bubble through portals (e.g. the GlobalSearch modal); only handle wheels
        // that physically happen inside the sidebar.
        const target = event.target as Node;
        if (!event.currentTarget.contains(target)) return;
        const navigation = event.currentTarget.querySelector<HTMLElement>("[data-sidebar-scroll]");
        // The navigation scrolls natively; only forward wheels from the logo, search and footer.
        if (!navigation || navigation.contains(target)) return;
        navigation.scrollTop += event.deltaY;
      }}
      className={` relative flex h-full min-h-0 flex-col border-r border-[#0f3157] bg-[#154273] px-3 py-4 text-white transition-all duration-300 ${collapsed ? "w-[82px]" : "w-[244px]"}`}
    >
      <div
        className={`flex shrink-0 items-center pb-4 ${collapsed ? "justify-center" : "justify-between"}`}
      >
        <Link href="/admin/dashboard" aria-label="TDTU Admin">
          <Image
            src="/images/logo12-7.png"
            alt="TDTU"
            width={612}
            height={338}
            priority
            className={`h-auto object-contain transition-all ${collapsed ? "w-20" : "w-36"}`}
          />
        </Link>
        {!collapsed ? <LanguageSwitcher /> : null}
      </div>
      {collapsed ? (
        <div className="flex shrink-0 justify-center pt-2">
          <LanguageSwitcher compact />
        </div>
      ) : null}
      <GlobalSearch collapsed={collapsed} />
      <nav
        data-sidebar-scroll
        className="my-2 min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-1"
        aria-label={t.adminNavigation}
      >
        {can("dashboard.read") ? (
          <SidebarNavItem
            href="/admin/dashboard"
            label={t.dashboard}
            icon={<LayoutDashboard size={18} strokeWidth={2} />}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("dashboard.read") ? (
          <SidebarNavItem
            href="/admin/reports"
            label={t.navReports}
            icon={<FileText size={18} />}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("event.read") || can("criteria.read") || can("semester.read") ? (
          <SidebarGroup
            collapsed={collapsed}
            label={eventLabels.group}
            icon={<CalendarDays size={18} />}
            active={eventGroupActive}
            open={eventOpen}
            onToggle={() => setEventOpen((value) => !value)}
            onExpand={() => {
              setCollapsed(false);
              setEventOpen(true);
            }}
          >
            {can("event.read") ? (
              <SidebarSubLink
                href="/admin/events"
                label={eventLabels.events}
                icon={<CalendarDays size={16} />}
                pathname={pathname}
              />
            ) : null}
            {can("criteria.read") ? (
              <SidebarSubLink
                href="/admin/criteria"
                label={eventLabels.criteria}
                icon={<ListChecks size={16} />}
                pathname={pathname}
              />
            ) : null}
            {can("semester.read") ? (
              <SidebarSubLink
                href="/admin/semesters"
                label={eventLabels.semesters}
                icon={<CalendarRange size={16} />}
                pathname={pathname}
              />
            ) : null}
          </SidebarGroup>
        ) : null}
        {showAcademicGroup ? (
          <SidebarGroup
            collapsed={collapsed}
            label={academicLabels.group}
            icon={<GraduationCap size={18} />}
            active={academicGroupActive}
            open={academicOpen}
            onToggle={() => setAcademicOpen((value) => !value)}
            onExpand={() => {
              setCollapsed(false);
              setAcademicOpen(true);
            }}
          >
            {canManageAcademicCatalog ? (
              <>
                <SidebarSubLink
                  href="/admin/academic/faculties"
                  label={academicLabels.faculties}
                  icon={<Building2 size={16} />}
                  pathname={pathname}
                />
                <SidebarSubLink
                  href="/admin/academic/majors"
                  label={academicLabels.majors}
                  icon={<BookOpen size={16} />}
                  pathname={pathname}
                />
              </>
            ) : null}
            {canManageClasses ? (
              <SidebarSubLink
                href="/admin/academic/classes"
                label={academicLabels.classes}
                icon={<School size={16} />}
                pathname={pathname}
              />
            ) : null}
            {canManageOrganizers ? (
              <SidebarSubLink
                href="/admin/organizers"
                label={academicLabels.organizers}
                icon={<Network size={16} />}
                pathname={pathname}
              />
            ) : null}
          </SidebarGroup>
        ) : null}
        {can("attendance.read") || can("attendance.manage") || can("attendance.session.manage") ? (
          <SidebarNavItem
            href="/admin/attendance"
            label={eventLabels.attendance}
            icon={<ScanLine size={18} strokeWidth={2} />}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("conduct-score.read") ? (
          <SidebarNavItem
            href="/admin/conduct-scores"
            label={conductScoreLabel}
            icon={<Award size={18} strokeWidth={2} />}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("conduct-score.read") ? (
          <SidebarNavItem
            href="/admin/score-gaps"
            label={t.navScoreGaps}
            icon={<Target size={18} strokeWidth={2} />}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("dashboard.read") ? (
          <SidebarNavItem
            href="/admin/faculty-kpi"
            label={t.navFacultyKpi}
            icon={<Gauge size={18} strokeWidth={2} />}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("appeal.read") ? (
          <SidebarNavItem
            href="/admin/appeals"
            label={t.navAppeals}
            icon={<MessageSquareWarning size={18} strokeWidth={2} />}
            badge={pendingAppealsCount}
            pathname={pathname}
            collapsed={collapsed}
          />
        ) : null}
        {can("user.read") || can("student.read") || can("faculty-staff.read") ? (
          <SidebarGroup
            collapsed={collapsed}
            label={t.users}
            icon={<Users size={18} />}
            active={pathname.startsWith("/admin/users")}
            open={usersOpen}
            onToggle={() => setUsersOpen((value) => !value)}
            onExpand={() => {
              setCollapsed(false);
              setUsersOpen(true);
            }}
          >
            <SidebarSubLink
              href="/admin/users/students"
              label={t.navStudents}
              icon={<Users size={16} />}
              pathname={pathname}
            />
            <SidebarSubLink
              href="/admin/users/staff"
              label={t.navStaff}
              icon={<UserRoundCog size={16} />}
              pathname={pathname}
            />
          </SidebarGroup>
        ) : null}
        {can("role.read") || can("permission.read") ? (
          <SidebarGroup
            collapsed={collapsed}
            label={t.authorization}
            icon={<ShieldCheck size={18} />}
            active={authorizationGroupActive}
            open={authorizationOpen}
            onToggle={() => setAuthorizationOpen((value) => !value)}
            onExpand={() => {
              setCollapsed(false);
              setAuthorizationOpen(true);
            }}
            collapsedClassName={sidebarLinkClass(collapsed, authorizationGroupActive)}
          >
            {can("role.read") ? (
              <SidebarSubLink
                href="/admin/roles"
                label={t.roles}
                icon={<ShieldCheck size={16} />}
                pathname={pathname}
              />
            ) : null}
            {can("permission.read") ? (
              <SidebarSubLink
                href="/admin/permissions"
                label={t.permissions}
                icon={<KeyRound size={16} />}
                pathname={pathname}
              />
            ) : null}
          </SidebarGroup>
        ) : null}
      </nav>
      <SidebarFooter
        collapsed={collapsed}
        userName={user.name}
        roleLabel={profile?.roles[0]?.displayName || profile?.roles[0]?.code || user.role}
        workspace={workspace}
        signOut={signOut}
      />
      <div className="absolute right-2 top-1/2 z-30 hidden -translate-y-1/2 translate-x-[85%] lg:block">
        <Tooltip label={collapsed ? t.expand : t.collapse} side="right">
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleCollapsed}
            aria-label={collapsed ? t.expand : t.collapse}
            className="!h-7 !w-7 !rounded-md !p-0 shadow-md"
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </Button>
        </Tooltip>
      </div>
    </aside>
  );
}
