"use client";

import { useCallback, useState, type FormEvent, type MutableRefObject } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { adminService } from "@/services/admin";
import type { AcademicKind, AcademicPayload, AcademicRecord, Faculty } from "@/types/admin";

export function useAcademicForm({
  kind,
  faculties,
  scopedFacultyId,
  canCreate,
  canEdit,
  busy,
  onSaved,
}: {
  kind: AcademicKind;
  faculties: Faculty[];
  scopedFacultyId?: string;
  canCreate: boolean;
  canEdit: boolean;
  busy: MutableRefObject<boolean>;
  onSaved: () => void;
}) {
  const { message } = useLanguage();
  const { execute, isLoading: pending } = useApi();
  const [editing, setEditing] = useState<AcademicRecord | null>(null);
  const [open, setOpen] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [formFacultyId, setFormFacultyId] = useState("");
  const [formMajorId, setFormMajorId] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const selectedFacultyId = scopedFacultyId ?? formFacultyId;
  const formMajors = faculties.find((faculty) => faculty.id === selectedFacultyId)?.majors ?? [];

  const openForm = useCallback(
    (item: AcademicRecord | null) => {
      if (busy.current) return;
      setActionError(null);
      setEditing(item);
      setFormFacultyId(item?.facultyId ?? item?.major?.faculty.id ?? "");
      setFormMajorId(item?.majorId ?? "");
      setFormVersion((version) => version + 1);
      setOpen(true);
    },
    [busy],
  );

  function closeForm() {
    if (!busy.current) setOpen(false);
  }

  function changeFormFaculty(value: string) {
    setFormFacultyId(value);
    setFormMajorId("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || (editing ? !canEdit : !canCreate)) return;
    const form = new FormData(event.currentTarget);
    const payload: AcademicPayload = {
      code: String(form.get("code") ?? ""),
      name: String(form.get("name") ?? ""),
      ...(kind === "majors" ? { facultyId: selectedFacultyId || undefined } : {}),
      ...(kind === "classes" ? { majorId: formMajorId || undefined } : {}),
    };
    setActionError(null);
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
          onError: setActionError,
          onSuccess: () => {
            setOpen(false);
            onSaved();
          },
        },
      );
    } finally {
      busy.current = false;
    }
  }

  return {
    editing,
    open,
    formVersion,
    formFacultyId: selectedFacultyId,
    formMajorId,
    setFormMajorId,
    formMajors,
    changeFormFaculty,
    pending,
    actionError,
    submit,
    openForm,
    closeForm,
  };
}
