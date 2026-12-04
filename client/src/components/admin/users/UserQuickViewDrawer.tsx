"use client";

import { Button } from "@/components/ui/Button";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { AdminUser } from "@/types/admin";

/** Read-only summary of a user, opened by double-clicking a row. */
export function UserQuickViewDrawer({
  user,
  open,
  mode,
  onClose,
  onEdit,
}: {
  user: AdminUser | null;
  open: boolean;
  mode?: "STUDENT" | "STAFF";
  onClose: () => void;
  onEdit: (user: AdminUser) => void;
}) {
  const { t } = useAdminTranslations();
  return (
    <OpsDetailDrawer
      open={open}
      onClose={onClose}
      title={t.view}
      storageKey={`ops.drawer.width.users.${mode ?? "all"}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t.cancel}
          </Button>
          {user && user.status !== "DISABLED" ? (
            <Button onClick={() => onEdit(user)}>{t.edit}</Button>
          ) : null}
        </>
      }
    >
      {user ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#bfd0e8] bg-[#f0f6fd] p-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#154a9b] text-sm font-bold text-white">
              {user.name.trim().charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-bold text-[#102a50]">{user.name}</span>
                {user.student?.studentCode ? (
                  <span className="rounded-md bg-[#154a9b] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    {user.student.studentCode}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 truncate text-xs text-[#52647d]">{user.email}</p>
            </div>
          </div>
          <div className="space-y-2.5 rounded-xl border border-[#e0e7f0] p-3.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#66758a]">{t.faculty}</span>
              <span className="font-medium text-[#102a50]">
                {user.student?.class?.major?.faculty?.name ?? user.primaryFaculty?.name ?? "—"}
              </span>
            </div>
            {user.student ? (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-[#66758a]">{t.major}</span>
                  <span className="font-medium text-[#102a50]">
                    {user.student.class?.major?.name ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#66758a]">{t.class}</span>
                  <span className="font-medium text-[#102a50]">
                    {user.student.class?.name ?? "—"}
                  </span>
                </div>
              </>
            ) : null}
            <div className="flex justify-between gap-2">
              <span className="text-[#66758a]">{t.status}</span>
              <span className="font-semibold text-[#102a50]">
                {user.status === "ACTIVE" ? t.active : t.disabled}
              </span>
            </div>
            <div className="flex items-start justify-between gap-2">
              <span className="text-[#66758a]">{t.roles}</span>
              <div className="flex flex-wrap justify-end gap-1">
                {user.userRoles.map(({ role }) => (
                  <span
                    key={role.id}
                    className="rounded bg-[#edf4fc] px-2 py-0.5 text-[11px] font-semibold text-[#154a9b]"
                  >
                    {role.displayName || role.code}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </OpsDetailDrawer>
  );
}
