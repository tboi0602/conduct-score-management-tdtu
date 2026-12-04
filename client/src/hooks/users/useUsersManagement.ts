"use client";

import { useCallback } from "react";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { useUserBulkActions } from "@/hooks/users/useUserBulkActions";
import { useUserDisable } from "@/hooks/users/useUserDisable";
import { useUserEditor } from "@/hooks/users/useUserEditor";
import { useUserFilterState } from "@/hooks/users/useUserFilterState";
import { useUserFormOptions } from "@/hooks/users/useUserFormOptions";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import type { UserFilters } from "@/types/admin";

export function useUsersManagement(mode?: "STUDENT" | "STAFF") {
  const access = useAdminAccess();
  const scoped = !access.can("user.read") && access.can("student.read");
  const { searchTerm, setSearchTerm, filters, setFacultyId, setMajorId, setClassId } =
    useUserFilterState(mode);
  const fetchUsers = useCallback(
    (page: number, limit: number) =>
      scoped
        ? adminService.listFacultyUsers(page, limit, filters)
        : adminService.listUsers(page, limit, filters),
    [filters, scoped],
  );
  const list = usePaginatedData(queryKeys.users.list(filters), fetchUsers);
  const { roles, faculties } = useUserFormOptions(scoped);
  const { bulkDeleteStudents, bulkDisableStaff } = useUserBulkActions(scoped);
  // One `?open=<id>` state shared by the edit modal and the quick-view drawer, so closing one
  // is seen by the other in the same render (two copies went out of sync and reopened the drawer).
  const [openId, setOpenId] = useUrlQueryState("open");
  const editor = useUserEditor(mode, scoped, setOpenId);
  const { deleting, setDeleting, confirmDelete } = useUserDisable(scoped, editor.setActionError);
  const applyFilters = (next: UserFilters) => {
    list.setPage(1);
    setFacultyId(next.facultyId ?? "");
    setMajorId(next.majorId ?? "");
    setClassId(next.classId ?? "");
  };
  return {
    ...list,
    scoped,
    openId,
    setOpenId,
    effectiveFacultyId: access.profile?.effectiveFaculty?.id ?? "",
    actionError: editor.actionError,
    actionFieldErrors: editor.actionFieldErrors,
    applyFilters,
    closeModal: editor.closeModal,
    confirmDelete,
    deleting,
    editing: editor.editing,
    faculties,
    filters,
    isModalOpen: editor.isModalOpen,
    isSaving: editor.isSaving,
    currentUserId: access.profile?.id,
    canBulkDeleteStudents:
      mode === "STUDENT" && (scoped ? access.can("student.delete") : access.can("user.delete")),
    canBulkManageStaff:
      mode === "STAFF" &&
      (scoped ? access.can("faculty-staff.disable") : access.can("user.update")),
    bulkDeleteStudents,
    bulkDisableStaff,
    canCreateStaff:
      mode === "STUDENT"
        ? access.can("user.create") || access.can("student.create")
        : access.can("user.create") || access.can("faculty-staff.create"),
    openCreate: editor.openCreate,
    openEdit: editor.openEdit,
    roles,
    searchTerm,
    setDeleting,
    setSearchTerm,
    submit: editor.submit,
  };
}
