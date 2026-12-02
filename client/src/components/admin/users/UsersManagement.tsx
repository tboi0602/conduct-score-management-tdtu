"use client";

import { Plus } from "lucide-react";
import { UserDetailDrawer } from "@/components/admin/users/UserDetailDrawer";
import { UserQuickViewDrawer } from "@/components/admin/users/UserQuickViewDrawer";
import { UsersBulkActions } from "@/components/admin/users/UsersBulkActions";
import { useUserColumns } from "@/components/admin/users/useUserColumns";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { usePageSelection } from "@/hooks/shared/usePageSelection";
import { useUserColumnFilters } from "@/hooks/users/useUserColumnFilters";
import { useUserSelectableIds } from "@/hooks/users/useUserSelectableIds";
import { useUserViewing } from "@/hooks/users/useUserViewing";
import { useUsersManagement } from "@/hooks/users/useUsersManagement";

type UserManagementMode = "STUDENT" | "STAFF";

export function UsersManagement({ mode }: { mode?: UserManagementMode }) {
  const state = useUsersManagement(mode);
  const { t } = useAdminTranslations();
  const { viewing, setViewing, openViewing, closeViewing } = useUserViewing({
    items: state.items,
    isModalOpen: state.isModalOpen,
    scoped: state.scoped,
    openId: state.openId,
    setOpenId: state.setOpenId,
  });
  const selectableIds = useUserSelectableIds(mode, state);
  const selection = usePageSelection(selectableIds);
  const canCreate = !mode || state.canCreateStaff;
  const { facultyFilter, majorFilter, classFilter, activeFilters } = useUserColumnFilters(state);

  const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useUserColumns({
    mode,
    page: state.page,
    limit: state.pagination.limit,
    currentUserId: state.currentUserId,
    t,
    facultyFilter,
    majorFilter,
    classFilter,
    onEdit: state.openEdit,
    onDelete: state.setDeleting,
  });

  return (
    <section className="flex h-full w-full overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <UsersBulkActions mode={mode} state={state} selection={selection} />
        <div className="min-h-0 flex-1 overflow-hidden">
          <SheetTable
            columns={visibleColumns}
            data={state.items}
            rowKey={(item) => item.id}
            isLoading={state.isLoading}
            error={state.error}
            pagination={state.pagination}
            onPageChange={state.setPage}
            onRowClick={openViewing}
            activeRowId={state.isModalOpen ? state.editing?.id : viewing?.id}
            toolbar={
              <SheetToolbar
                search={state.searchTerm}
                onSearchChange={state.setSearchTerm}
                searchPlaceholder={t.searchPlaceholder}
                columns={allColumns}
                hiddenColumnKeys={hiddenKeys}
                onToggleColumn={toggleColumn}
                activeFilters={activeFilters}
                onClearFilters={() => {
                  state.setSearchTerm("");
                  state.applyFilters({});
                }}
                actions={
                  canCreate ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setViewing(null);
                        state.openCreate();
                      }}
                    >
                      <Plus size={15} />
                      {mode === "STAFF"
                        ? t.addStaff
                        : mode === "STUDENT"
                          ? t.addStudent
                          : t.addUser}
                    </Button>
                  ) : null
                }
              />
            }
          />
        </div>
      </div>
      <UserQuickViewDrawer
        user={viewing}
        open={Boolean(viewing) && !state.isModalOpen}
        mode={mode}
        onClose={closeViewing}
        onEdit={(target) => {
          setViewing(null);
          state.openEdit(target);
        }}
      />
      <UserDetailDrawer
        open={state.isModalOpen}
        user={state.editing}
        isSelf={Boolean(state.editing && state.editing.id === state.currentUserId)}
        mode={mode}
        roles={state.roles}
        faculties={state.faculties}
        scopedFacultyId={state.scoped ? state.effectiveFacultyId : undefined}
        onSubmit={state.submit}
        onClose={state.closeModal}
        saving={state.isSaving}
        error={state.actionError}
        apiFieldErrors={state.actionFieldErrors}
      />
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={() => state.setDeleting(null)}
        onConfirm={state.confirmDelete}
        title={t.confirmDisableUser}
        description={t.confirmDisableUserDescription}
        confirmLabel={t.disable}
        subject={
          state.deleting
            ? `${state.deleting.name}${state.deleting.student?.studentCode ? ` (${state.deleting.student.studentCode})` : ""} — ${state.deleting.email}`
            : ""
        }
      />
    </section>
  );
}
