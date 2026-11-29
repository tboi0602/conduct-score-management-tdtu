"use client";

import { ArrowLeftRight, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { useWorkspaceSwitch } from "@/hooks/auth/useWorkspaceSwitch";

export function SidebarFooter({
  collapsed,
  userName,
  roleLabel,
  workspace,
  signOut,
  toggleCollapsed,
}: {
  collapsed: boolean;
  userName: string;
  roleLabel: string;
  workspace: ReturnType<typeof useWorkspaceSwitch>;
  signOut: () => void;
  toggleCollapsed: () => void;
}) {
  const { t } = useAdminTranslations();
  return (
    <div className="shrink-0 space-y-2 border-t pt-4 border-white/30 bg-transparent ">
      <div className={`rounded-2xl bg-transparent`}>
        <div className={`flex items-center ${collapsed ? "justify-center" : "gap-3"}`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-sm font-bold text-[#154273]">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{userName}</p>
              <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-white/75">
                {roleLabel}
              </p>
            </div>
          ) : null}
        </div>
        {collapsed ? (
          <>
            {workspace.canUseStudentWorkspace ? (
              <Tooltip label={t.studentWorkspace} side="right" className="w-full">
                <button
                  type="button"
                  disabled={workspace.isSwitching}
                  onClick={() => workspace.switchWorkspace("STUDENT")}
                  aria-label={t.studentWorkspace}
                  className="mt-2 grid h-9 w-full place-items-center rounded-lg text-[#f5f5f6] transition hover:text-blue-900 hover:bg-[#e3edf9] disabled:cursor-wait disabled:opacity-60"
                >
                  <ArrowLeftRight size={17} />
                </button>
              </Tooltip>
            ) : null}
            <Tooltip label={t.logout} side="right" className="w-full">
              <button
                type="button"
                onClick={signOut}
                aria-label={t.logout}
                className="mt-2 grid h-9 w-full place-items-center rounded-lg text-[#bd3343] transition hover:bg-[#ffecef]"
              >
                <LogOut size={17} />
              </button>
            </Tooltip>
            <Tooltip label={t.expand} side="right" className="hidden w-full lg:block">
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={t.expand}
                className="mt-2 grid h-9 w-full place-items-center rounded-lg text-[#fcfcfd] transition hover:bg-[#edf4fc] hover:text-[#154a9b]"
              >
                <PanelLeftOpen size={17} />
              </button>
            </Tooltip>
          </>
        ) : (
          <>
            {workspace.canUseStudentWorkspace ? (
              <button
                type="button"
                disabled={workspace.isSwitching}
                onClick={() => workspace.switchWorkspace("STUDENT")}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#bed0e7] bg-[#edf4fc] px-3 py-2 text-xs font-bold text-[#154a9b] transition hover:bg-[#e3edf9] active:scale-[.98] disabled:cursor-wait disabled:opacity-60"
              >
                <ArrowLeftRight size={15} />
                {workspace.isSwitching ? t.switchingWorkspace : t.studentWorkspace}
              </button>
            ) : null}
            <button
              type="button"
              onClick={signOut}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-[#d9e2ed] bg-white px-3 py-2 text-xs font-bold text-[#52647d] transition hover:border-[#e7aeb5] hover:text-[#bd3343] active:scale-[.98]"
            >
              <LogOut size={15} />
              {t.logout}
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={t.collapse}
              className="mt-2 hidden w-full items-center justify-center gap-2 rounded-lg border border-[#d9e2ed]/30 bg-white/10 px-3 py-2 text-xs font-bold text-white/60 transition hover:border-[#d9e2ed]/40 hover:text-white active:scale-[.98] lg:flex"
            >
              <PanelLeftClose size={15} />
              {t.collapse}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
