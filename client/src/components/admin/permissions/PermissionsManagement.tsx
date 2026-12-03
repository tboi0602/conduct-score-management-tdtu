"use client";

import { useMemo } from "react";
import { KeyRound, Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { usePermissionsManagement } from "@/hooks/rbac/usePermissionsManagement";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import type { Permission } from "@/types/admin";

export function PermissionsManagement() {
  const [search, setSearch] = useUrlQueryState("search");
  const state = usePermissionsManagement(search);
  const { t } = useAdminTranslations();

  const columnDefs = useMemo<ColumnDef<Permission>[]>(
    () => [
      {
        key: "permission",
        title: t.permissionCode,
        width: 260,
        render: (item) => (
          <span className="inline-flex items-center gap-1.5 rounded bg-[#edf4fc] px-2 py-0.5">
            <KeyRound size={12} className="text-[#154a9b]" />
            <code className="text-xs font-bold text-[#154a9b]">{item.permission}</code>
          </span>
        ),
      },
      {
        key: "description",
        title: t.description,
        render: (item) => (
          <span className="text-[#52647d]">{item.description ?? t.noDescription}</span>
        ),
      },
      ...(state.canEdit
        ? [
            {
              key: "actions",
              title: t.actions,
              width: 72,
              align: "center" as const,
              sticky: "right" as const,
              render: (item: Permission) => (
                <div className="flex justify-center">
                  <IconButton
                    label={t.edit}
                    tone="brand"
                    className="!h-7 !w-7 !rounded-lg"
                    onClick={(e) => {
                      e.stopPropagation();
                      state.openEdit(item);
                    }}
                  >
                    <Pencil size={13} />
                  </IconButton>
                </div>
              ),
            },
          ]
        : []),
    ],
    [state, t],
  );

  const { allColumns, visibleColumns, hiddenKeys, toggleColumn } = useColumns(
    columnDefs,
    "sheet.columns.permissions",
  );

  return (
    <section aria-label={t.permissionTitle} className="flex h-full w-full overflow-hidden">
      <div className="min-w-0 flex-1 overflow-hidden">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(item) => item.id}
          isLoading={state.isLoading}
          error={state.error}
          pagination={state.pagination}
          onPageChange={state.setPage}
          onRowClick={state.canEdit ? (item) => state.openEdit(item) : undefined}
          activeRowId={state.isModalOpen ? state.editing?.id : null}
          toolbar={
            <SheetToolbar
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder={t.permissionCode}
              columns={allColumns}
              hiddenColumnKeys={hiddenKeys}
              onToggleColumn={toggleColumn}
            />
          }
        />
      </div>

      <OpsDetailDrawer
        open={state.isModalOpen}
        onClose={state.closeModal}
        title={t.editPermission}
        subtitle={state.editing?.permission}
        storageKey="ops.drawer.width.permissions"
        fullWidthOnMobile
        footer={
          <>
            <Button variant="secondary" disabled={state.isSaving} onClick={state.closeModal}>
              {t.cancel}
            </Button>
            <Button type="submit" form="permission-edit-form" loading={state.isSaving}>
              {t.save}
            </Button>
          </>
        }
      >
        <form
          id="permission-edit-form"
          key={state.editing?.id ?? "edit"}
          onSubmit={state.submit}
          aria-busy={state.isSaving}
          className="space-y-4"
        >
          <Input
            label={t.permissionCode}
            name="permission"
            required
            readOnly
            defaultValue={state.editing?.permission ?? ""}
            className="font-mono"
          />
          <Textarea
            label={t.description}
            name="description"
            disabled={state.isSaving}
            defaultValue={state.editing?.description ?? ""}
            rows={5}
            className="resize-none"
          />
          {state.actionError ? (
            <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-xs text-[#b72e3f]">
              {state.actionError}
            </p>
          ) : null}
        </form>
      </OpsDetailDrawer>
    </section>
  );
}
