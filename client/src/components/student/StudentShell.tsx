"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  CalendarDays,
  CalendarRange,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  QrCode,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { SidebarFooter } from "@/components/admin/sidebar/SidebarFooter";
import { SidebarNavItem } from "@/components/admin/sidebar/SidebarNavItem";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { IconButton } from "@/components/ui/IconButton";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { StudentBottomNav } from "@/components/student/StudentBottomNav";
import { AttendanceFailureWatcher } from "@/components/student/AttendanceFailureWatcher";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useWorkspaceSwitch } from "@/hooks/auth/useWorkspaceSwitch";
import { useStudentNavigation } from "@/hooks/layout/useStudentNavigation";
import { getAuthSession } from "@/lib/auth-storage";
import { studentEventMessages } from "@/i18n/student-event-messages";

export function StudentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const { profile } = useAdminAccess();
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];

  useEffect(() => {
    const session = getAuthSession();
    if (!session) {
      router.replace("/login");
      return;
    }
    setIsAuthorized(true);
  }, [router]);
  const workspace = useWorkspaceSwitch(profile?.isStudent, profile?.permissions);
  const has = (permission: string) =>
    profile?.permissions.some(
      (item) => item.permission === "*" || item.permission === permission,
    ) ?? false;
  const canAppeal = has("appeal.read-own");
  const canReadNotifications = has("notification.read-own");
  const navigation = useStudentNavigation(canAppeal, canReadNotifications);
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const links = [
    { href: "/dashboard", label: t.overview, icon: LayoutDashboard },
    ...(has("event.read") ? [{ href: "/events", label: t.events, icon: CalendarDays }] : []),
    ...(has("conduct-score.read-own")
      ? [{ href: "/conduct-scores", label: t.conductScoreResults, icon: Award }]
      : []),
    { href: "/qr-scan", label: t.qrScanner, icon: QrCode },
    { href: "/schedule", label: t.schedule, icon: CalendarRange },
    ...(canAppeal
      ? [
          {
            href: "/appeals",
            label: t.appeals,
            icon: MessageSquareWarning,
            badge: navigation.pendingAppeals,
          },
        ]
      : []),
    ...(canReadNotifications
      ? [
          {
            href: "/notifications",
            label: t.notifications,
            icon: Bell,
            badge: navigation.unreadNotifications,
          },
        ]
      : []),
  ];

  const sidebar = (
    <aside className="flex h-full min-h-0 w-[244px] flex-col border-r border-[#0f3157] bg-[#154273] px-3 py-4 text-white">
      <div className="flex shrink-0 items-center justify-between pb-4">
        <Link href="/dashboard" aria-label={t.brand}>
          <Image
            src="/images/logo12-7.png"
            alt="TDTU"
            width={612}
            height={338}
            priority
            className="h-auto w-36 object-contain"
          />
        </Link>
        <LanguageSwitcher />
      </div>
      <nav
        className="my-2 min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-1"
        aria-label={t.brand}
      >
        {links.map(({ href, label, icon: Icon, badge }) => (
          <SidebarNavItem
            key={href}
            href={href}
            label={label}
            icon={<Icon size={18} strokeWidth={2} />}
            badge={badge}
            // Keep "Events" highlighted on an event detail page.
            pathname={href === "/events" && pathname.startsWith("/events/") ? href : pathname}
            collapsed={false}
          />
        ))}
      </nav>
      <SidebarFooter
        collapsed={false}
        userName={profile?.name ?? t.profile}
        roleLabel={profile?.student?.studentCode ?? profile?.email ?? ""}
        userHref="/profile"
        managementLabel={t.managementWorkspace}
        workspace={workspace}
        signOut={workspace.logout}
      />
    </aside>
  );

  if (!isAuthorized) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="min-h-[100dvh] bg-[#f5f7fa] lg:grid lg:grid-cols-[244px_1fr]">
      <AttendanceFailureWatcher />
      <div className="sticky top-0 hidden h-[100dvh] min-h-0 lg:block">{sidebar}</div>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#d8e2ed] bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard">
          <Image
            src="/images/logo.png"
            alt="TDTU"
            width={612}
            height={338}
            className="w-24 object-contain"
          />
        </Link>
        <IconButton
          label={t.openMenu}
          tone="brand"
          className="!h-10 !w-10 !rounded-lg"
          onClick={() => setMobileOpen(true)}
        >
          <Menu size={20} />
        </IconButton>
      </header>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#0b1f3a]/45 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="h-full w-[244px] max-w-[88vw] animate-[slide-in_.25s_ease-out]">
            {sidebar}
          </div>
          <IconButton
            label={t.closeMenu}
            tone="brand"
            className="!absolute right-4 top-4 !h-10 !w-10 !rounded-lg bg-white shadow-lg"
            onClick={() => setMobileOpen(false)}
          >
            <X size={19} />
          </IconButton>
        </div>
      ) : null}
      <main id="main-content" className="min-w-0 px-4 pb-32 pt-6 sm:px-7 lg:px-10 lg:pb-10 lg:pt-8">
        {children}
      </main>
      <StudentBottomNav
        label={t.quickNavigation}
        pathname={pathname}
        events={has("event.read") ? { href: "/events", label: t.events } : undefined}
        scanner={{ href: "/qr-scan", label: t.qrScanner }}
        score={
          has("conduct-score.read-own")
            ? { href: "/conduct-scores", label: t.dashboardConductScore }
            : undefined
        }
      />
    </div>
  );
}
