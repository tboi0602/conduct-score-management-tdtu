"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/ToastProvider";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { prependCachedEntity, updateCachedEntity } from "@/lib/admin-query-cache";
import { queryKeys } from "@/lib/query-keys";
import { buildUserPayload, staffFieldErrorsByCode } from "@/lib/user-payload";
import { adminService } from "@/services/admin";
import { HttpError } from "@/services/http";
import type { AdminUser } from "@/types/admin";

/** Create/edit modal state and the submit flow for the user form. */
export function useUserEditor(
  mode: "STUDENT" | "STAFF" | undefined,
  scoped: boolean,
  setOpenId: (id: string) => void,
) {
  const { t } = useAdminTranslations();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionFieldErrors, setActionFieldErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const openEditFromParam = useCallback((user: AdminUser) => {
    setEditing(user);
    setActionError(null);
    setActionFieldErrors({});
    setModalOpen(true);
  }, []);
  const setOpenParam = (id: string | null) => setOpenId(id ?? "");
  const openCreate = () => {
    setEditing(null);
    setActionError(null);
    setActionFieldErrors({});
    setModalOpen(true);
    setOpenParam(null);
  };
  const openEdit = (user: AdminUser) => {
    openEditFromParam(user);
    setOpenParam(user.id);
    if (!scoped) {
      adminService
        .getUser(user.id)
        .then((res) => setEditing(res.data))
        .catch(() => {
          // Keep existing row data if detail fetch fails
        });
    }
  };
  const closeModal = () => {
    if (!isSaving) {
      setModalOpen(false);
      setEditing(null);
      setActionError(null);
      setActionFieldErrors({});
      setOpenParam(null);
    }
  };
  const submit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setActionError(null);
      setActionFieldErrors({});
      setIsSaving(true);
      const form = new FormData(event.currentTarget);
      const payload = buildUserPayload(form, mode);
      try {
        const response = editing
          ? await (scoped
              ? adminService.updateFacultyUser(editing.id, payload)
              : adminService.updateUser(editing.id, payload))
          : await (scoped
              ? adminService.createFacultyUser(payload)
              : adminService.createUser(payload));
        if (editing) updateCachedEntity(queryClient, queryKeys.users.all, response.data);
        else prependCachedEntity(queryClient, queryKeys.users.all, response.data);
        void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
        setModalOpen(false);
        setEditing(null);
        setOpenParam(null);
        showToast(
          mode === "STAFF"
            ? editing
              ? t.staffUpdateSuccess
              : t.staffCreateSuccess
            : editing
              ? t.userUpdated
              : t.userCreated,
        );
      } catch (error) {
        let toastMessage = extractServerErrorMessage(
          error,
          mode === "STAFF" ? t.staffSaveError : t.userSaveError,
        );
        if (mode === "STAFF" && error instanceof HttpError) {
          const fieldByCode = staffFieldErrorsByCode(t);
          const fieldError = fieldByCode[error.code];
          if (fieldError) {
            setActionFieldErrors({ [fieldError.field]: fieldError.message });
            toastMessage = fieldError.message;
          } else {
            setActionError(toastMessage);
          }
        } else {
          setActionError(toastMessage);
        }
        showToast(toastMessage, "error");
      } finally {
        setIsSaving(false);
      }
    },
    [editing, mode, queryClient, scoped, showToast, t],
  );
  return {
    editing,
    isModalOpen,
    actionError,
    setActionError,
    actionFieldErrors,
    isSaving,
    openCreate,
    openEdit,
    closeModal,
    submit,
  };
}
