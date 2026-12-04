"use client";

import { ArrowLeftRight, LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { useWorkspaceSwitch } from "@/hooks/auth/useWorkspaceSwitch";

export function SidebarFooter({
  collapsed,
  userName,
  roleLabel,
  workspace,
  signOut,
  managementLabel,
  userHref,
}: {
  collapsed: boolean;
  userName: string;
  roleLabel: string;
  workspace: ReturnType<typeof useWorkspaceSwitch>;
  signOut: () => void;
  /** Set by the student shell: the switch button then leads to the management workspace. */
  managementLabel?: string;
  userHref?: string;
}) {
  const { t } = useAdminTranslations();
  const toManagement = Boolean(managementLabel);
  const canSwitch = toManagement
    ? workspace.canUseManagementWorkspace
    : workspace.canUseStudentWorkspace;
  const switchLabel = managementLabel ?? t.studentWorkspace;
  const switchWorkspace = () => workspace.switchWorkspace(toManagement ? "ADMIN" : "STUDENT");

  return (
    <div className="shrink-0 space-y-2 border-t border-white/30 bg-transparent pt-4">
      <UserBlock
        href={userHref}
        className={`flex items-center ${collapsed ? "justify-center" : "gap-3"}`}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-sm font-bold text-[#154273]">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        {!collapsed ? (
          <span className="block min-w-0">
            <span className="block truncate text-sm font-bold text-white">{userName}</span>
            <span className="mt-0.5 block truncate text-[11px] font-semibold tracking-wide text-white/75">
              {roleLabel}
            </span>
          </span>
        ) : null}
      </UserBlock>
      {collapsed ? (
        <>
          {canSwitch ? (
            <Tooltip label={switchLabel} side="right" className="w-full">
              <Button
                variant="ghost"
                disabled={workspace.isSwitching}
                onClick={switchWorkspace}
                aria-label={switchLabel}
                className="w-full !text-[#f5f5f6] hover:!bg-[#e3edf9] hover:!text-[#154a9b]"
              >
                <ArrowLeftRight size={17} />
              </Button>
            </Tooltip>
          ) : null}
          <Tooltip label={t.logout} side="right" className="w-full">
            <Button
              variant="ghost"
              onClick={signOut}
              aria-label={t.logout}
              className="w-full !text-[#bd3343] hover:!bg-[#ffecef]"
            >
              <LogOut size={17} />
            </Button>
          </Tooltip>
        </>
      ) : (
        <>
          {canSwitch ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={workspace.isSwitching}
              onClick={switchWorkspace}
              className="w-full !border-[#bed0e7] !bg-[#edf4fc] !font-bold !text-[#154a9b] hover:!bg-[#e3edf9]"
            >
              <ArrowLeftRight size={15} />
              {workspace.isSwitching ? t.switchingWorkspace : switchLabel}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={signOut}
            className="w-full !font-bold !text-[#52647d] hover:!border-[#e7aeb5] hover:!text-[#bd3343]"
          >
            <LogOut size={15} />
            {t.logout}
          </Button>
        </>
      )}
    </div>
  );
}

function UserBlock({
  href,
  className,
  children,
}: {
  href?: string;
  className: string;
  children: ReactNode;
}) {
  return href ? (
    <Link href={href} className={`${className} rounded-lg transition hover:bg-white/10`}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}
