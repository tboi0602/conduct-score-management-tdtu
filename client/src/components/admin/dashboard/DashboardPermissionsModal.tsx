"use client";

import { useMemo } from "react";
import { Modal } from "@/components/ui/Modal";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { permissionGroupLabels } from "@/i18n/admin-messages";
import type { Permission } from "@/types/admin";

/** Lists the signed-in user's permissions grouped by resource. */
export function DashboardPermissionsModal({
  open,
  onClose,
  permissions,
}: {
  open: boolean;
  onClose: () => void;
  permissions: Permission[];
}) {
  const { t } = useDashboardText();
  const { locale } = useAdminTranslations();
  const groupLabels = permissionGroupLabels[locale];
  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const group = permission.permission === "*" ? "system" : permission.permission.split(".")[0];
      groups.set(group, [...(groups.get(group) ?? []), permission]);
    }
    return [...groups.entries()];
  }, [permissions]);

  return (
    <Modal open={open} onClose={onClose} title={t.permissionDetails}>
      <div className="space-y-5">
        {groupedPermissions.map(([group, items]) => (
          <section key={group}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#154a9b]">
              {groupLabels[group] ?? group} ({items.length})
            </h3>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {items.map((permission) => (
                <div key={permission.id} className="rounded-xl border border-[#e1e8f0] p-3">
                  <p className="font-mono text-xs font-bold text-[#263b58]">
                    {permission.permission}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#66758a]">{permission.description}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
