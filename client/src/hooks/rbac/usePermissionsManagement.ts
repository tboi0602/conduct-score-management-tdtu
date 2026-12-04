"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { adminService } from "@/services/admin";
import type { Permission } from "@/types/admin";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import {
  prependCachedEntity,
  removeCachedEntity,
  updateCachedEntity,
} from "@/lib/admin-query-cache";
import { queryKeys } from "@/lib/query-keys";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { useApi } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";

export function usePermissionsManagement(search = "") {
  const { t } = useAdminTranslations();
  const access = useAdminAccess();
  const canEdit = access.can("permission.update");
  const { execute, isLoading: isSaving, error: actionError, clearError } = useApi();
  const debouncedSearch = useDebounce(search, 500);
  const effectiveSearch = debouncedSearch.trim().length > 2 ? debouncedSearch.trim() : "";
  const list = usePaginatedData(
    [...queryKeys.permissions.all, effectiveSearch],
    (page, limit) => adminService.listPermissions(page, limit, effectiveSearch),
    50,
    { enabled: !access.isLoading && access.can("permission.read") },
  );
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Permission | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Permission | null>(null);

  const openEditFromParam = useCallback(
    (item: Permission) => {
      if (!canEdit || isSaving) return;
      setEditing(item);
      clearError();
      setModalOpen(true);
    },
    [canEdit, clearError, isSaving],
  );
  const [openId, setOpenId] = useUrlQueryState("open");
  useEffect(() => {
    if (!openId || editing?.id === openId) return;
    const found = list.items.find((item) => item.id === openId);
    if (found) openEditFromParam(found);
  }, [editing?.id, list.items, openEditFromParam, openId]);
  const setOpenParam = (id: string | null) => setOpenId(id ?? "");

  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!editing || !canEdit || isSaving) return;
      const form = new FormData(event.currentTarget);
      const payload = {
        permission: String(form.get("permission") ?? ""),
        description: String(form.get("description") ?? "") || null,
      };
      await execute(() => adminService.updatePermission(editing.id, payload), {
        successMessage: t.permissionSaved,
        onSuccess: (response) => {
          updateCachedEntity(queryClient, queryKeys.permissions.all, response.data);
          setModalOpen(false);
          setEditing(null);
          setOpenParam(null);
        },
      });
    },
    [canEdit, editing, execute, isSaving, queryClient, t.permissionSaved],
  );

  const confirmDelete = useCallback(async () => {
    setDeleting(null);
  }, []);

  const openCreate = () => {
    setEditing(null);
    clearError();
    setModalOpen(true);
    setOpenParam(null);
  };
  const openEdit = (item: Permission) => {
    if (!canEdit || isSaving) return;
    openEditFromParam(item);
    setOpenParam(item.id);
  };
  const closeModal = () => {
    if (!isSaving) {
      setModalOpen(false);
      setEditing(null);
      clearError();
      setOpenParam(null);
    }
  };
  return {
    ...list,
    canEdit,
    actionError,
    closeModal,
    confirmDelete,
    deleting,
    editing,
    isModalOpen,
    isSaving,
    openCreate,
    openEdit,
    setDeleting,
    submit,
  };
}
