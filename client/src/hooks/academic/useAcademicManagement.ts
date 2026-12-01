"use client";

import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi, extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAcademicOptions } from "@/hooks/academic/useAcademicOptions";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useDebounce } from "@/hooks/shared/useDebounce";
import { usePaginatedData } from "@/hooks/shared/usePaginatedData";
import { useUrlQueryState } from "@/hooks/shared/useUrlQueryState";
import { academicMessages } from "@/i18n";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import type { AcademicKind, AcademicPayload, AcademicRecord } from "@/types/admin";

export function useAcademicManagement(kind: AcademicKind) {
  const { message, locale } = useLanguage();
  const { t } = useAdminTranslations();
  const { can, profile } = useAdminAccess();
  const text = academicMessages[locale];
  const isClass = kind === "classes";
  const canCreate = can(isClass ? "academic.class.create" : "academic.create");
  const canEdit = can(isClass ? "academic.class.update" : "academic.update");
  const canDelete = can("academic.delete");
  const classScoped = isClass && !can("event.manage-any-unit");
  const scopedFaculty = classScoped ? profile?.effectiveFaculty : undefined;
  const showFacultyFilter = kind !== "faculties" && !classScoped;

  const queryClient = useQueryClient();
  const { execute, isLoading: pending, error: actionError, clearError } = useApi();
  const busy = useRef(false);
  const [searchTerm, setSearchTerm] = useUrlQueryState("search");
  const [facultyParam, setFacultyParam] = useUrlQueryState("facultyId");
  const [majorParam, setMajorParam] = useUrlQueryState("majorId");
  const debouncedSearch = useDebounce(searchTerm.trim(), 500);
  const search = debouncedSearch.length >= 3 ? debouncedSearch : undefined;
  const facultyId = showFacultyFilter ? facultyParam : "";
  const majorId = isClass ? majorParam : "";
  const optionQuery = useAcademicOptions();
  const faculties = optionQuery.data?.data ?? [];
  const filterFacultyId = scopedFaculty?.id ?? facultyId;
  const filterMajors = filterFacultyId
    ? (faculties.find((faculty) => faculty.id === filterFacultyId)?.majors ?? [])
    : classScoped
      ? []
      : faculties.flatMap((faculty) => faculty.majors);
  const list = usePaginatedData(
    queryKeys.academic.list(kind, search, facultyId, majorId),
    (page, limit) =>
      adminService.listAcademic(kind, page, limit, {
        search,
        facultyId: facultyId || undefined,
        majorId: majorId || undefined,
      }),
  );
  const listError = list.requestError
    ? extractServerErrorMessage(list.requestError, t.loadError)
    : null;

  const [editing, setEditing] = useState<AcademicRecord | null>(null);
  const [deleting, setDeleting] = useState<AcademicRecord | null>(null);
  const [open, setOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formMajorId, setFormMajorId] = useState("");
  const selectedFacultyId = scopedFaculty?.id ?? formFacultyId;
  const formMajors = faculties.find((faculty) => faculty.id === selectedFacultyId)?.majors ?? [];

  function changeFacultyFilter(value: string) {
    setFacultyParam(value);
    if (isClass && value !== facultyId) setMajorParam("");
  }

  function clearFilters() {
    setSearchTerm("");
    setFacultyParam("");
    setMajorParam("");
  }

  function openForm(item: AcademicRecord | null) {
    if (busy.current) return;
    clearError();
    setEditing(item);
    setFormFacultyId(item?.facultyId ?? item?.major?.faculty.id ?? "");
    setFormMajorId(item?.majorId ?? "");
    setFormVersion((version) => version + 1);
    setOpen(true);
  }

  function closeForm() {
    if (!busy.current) setOpen(false);
  }

  function changeFormFaculty(value: string) {
    setFormFacultyId(value);
    setFormMajorId("");
  }

  function selectDelete(item: AcademicRecord | null) {
    if (busy.current) return;
    clearError();
    setDeleting(item);
  }

  function refreshCatalogs() {
    // Names, parent relationships and counts affect other lists, filters and organizing units.
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.academic.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.organizers.all }),
    ]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || (editing ? !canEdit : !canCreate)) return;
    const form = new FormData(event.currentTarget);
    const payload: AcademicPayload = {
      code: String(form.get("code") ?? ""),
      name: String(form.get("name") ?? ""),
      ...(kind === "majors" ? { facultyId: selectedFacultyId || undefined } : {}),
      ...(isClass ? { majorId: formMajorId || undefined } : {}),
    };
    busy.current = true;
    try {
      await execute(
        () =>
          editing
            ? adminService.updateAcademic(kind, editing.id, payload)
            : adminService.createAcademic(kind, payload),
        {
          successMessage: message.common.academicSaved,
          fallbackMessage: message.common.academicSaveError,
          onSuccess: () => {
            setOpen(false);
            refreshCatalogs();
          },
        },
      );
    } finally {
      busy.current = false;
    }
  }

  async function confirmDelete() {
    if (!deleting || !canDelete || busy.current) return;
    busy.current = true;
    try {
      await execute(() => adminService.deleteAcademic(kind, deleting.id), {
        successMessage: message.common.academicDeleted,
        fallbackMessage: message.common.academicDeleteError,
        onSuccess: () => {
          if (list.page > 1 && !list.pagination.hasNextPage && list.items.length === 1) {
            list.setPage(list.page - 1);
          }
          setDeleting(null);
          refreshCatalogs();
        },
      });
    } finally {
      busy.current = false;
    }
  }

  return {
    ...list,
    text,
    listError,
    canCreate: canCreate && (!classScoped || Boolean(scopedFaculty)),
    canEdit,
    canDelete,
    searchTerm,
    setSearchTerm,
    facultyId,
    majorId,
    setMajorId: setMajorParam,
    changeFacultyFilter,
    clearFilters,
    showFacultyFilter,
    faculties,
    filterMajors,
    classScoped,
    scopedFaculty,
    formFacultyId: selectedFacultyId,
    formMajorId,
    setFormMajorId,
    formMajors,
    changeFormFaculty,
    optionsError: optionQuery.error
      ? extractServerErrorMessage(optionQuery.error, t.loadError)
      : null,
    editing,
    formVersion,
    deleting,
    selectDelete,
    open,
    pending,
    actionError,
    submit,
    confirmDelete,
    openForm,
    closeForm,
  };
}
