"use client";

import Image from "next/image";
import { Menu } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AdminSidebar } from "@/components/admin/sidebar/AdminSidebar";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminSidebar } from "@/hooks/layout/useAdminSidebar";
import { useWorkspaceSwitch } from "@/hooks/auth/useWorkspaceSwitch";
import { usePendingAppealsCount } from "@/hooks/appeals/usePendingAppealsCount";

export function AdminShell({ children }: { children: ReactNode }) {
  const [usersOpen, setUsersOpen] = useState(false);
  const sidebarState = useAdminSidebar();
  const { user, collapsed, mobileOpen, setMobileOpen } = sidebarState;
  const { can, profile } = useAdminAccess();
  const pendingAppealsCount = usePendingAppealsCount(can("appeal.read"));
  const workspace = useWorkspaceSwitch(profile?.isStudent, profile?.permissions);
  const router = useRouter();
  const lacksManagementAccess = Boolean(profile) && !workspace.canUseManagementWorkspace;
  useEffect(() => {
    if (lacksManagementAccess) router.replace("/dashboard");
  }, [lacksManagementAccess, router]);
  if (!user || lacksManagementAccess) return <PageLoadingSkeleton />;
  const sidebar = (
    <AdminSidebar
      state={sidebarState}
      user={user}
      usersOpen={usersOpen}
      setUsersOpen={setUsersOpen}
      workspace={workspace}
      pendingAppealsCount={pendingAppealsCount}
    />
  );
  return (
    <div
      className={`min-h-[100dvh] bg-[#f3f6fa] lg:grid ${collapsed ? "lg:grid-cols-[82px_1fr]" : "lg:grid-cols-[244px_1fr]"}`}
    >
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">{sidebar}</div>
      <div className="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-between border-b border-[#dce4ef] bg-white/95 px-4 backdrop-blur lg:hidden">
        <div>
          <Image
            src="/images/logo.png"
            alt="TDTU"
            width={160}
            height={64}
            className=" w-24 object-contain"
          />
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Menu"
          className="grid h-10 w-10 place-items-center rounded-lg bg-[#edf4fc] text-[#154a9b]"
        >
          <Menu size={20} />
        </button>
      </div>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#0b1f3a]/35 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="h-full w-[276px]">{sidebar}</div>
        </div>
      ) : null}
      <main className="flex h-dvh min-w-0 flex-col overflow-hidden px-3 pb-3 pt-[4.75rem] sm:px-4 lg:col-start-2 lg:px-6 lg:pb-5 lg:pt-5">
        <div className="relative min-h-0 w-full flex-1 overflow-auto">{children}</div>
      </main>
    </div>
  );
}
