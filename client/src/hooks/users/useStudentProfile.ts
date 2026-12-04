"use client";

import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { studentEventMessages } from "@/i18n/student-event-messages";
import { getAuthSession, saveAuthSession } from "@/lib/auth-storage";
import { queryKeys } from "@/lib/query-keys";
import { adminService } from "@/services/admin";
import { HttpError } from "@/services/http";
import type { StudentProfilePayload } from "@/types/admin";

type ProfileField = keyof StudentProfilePayload;
type FieldErrors = Partial<Record<ProfileField, string>>;
const fields: ProfileField[] = ["name", "phone", "dateOfBirth", "address"];

export function useStudentProfile() {
  const { locale } = useLanguage();
  const t = studentEventMessages[locale];
  const action = useApi();
  const client = useQueryClient();
  const inFlight = useRef(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [version, setVersion] = useState(0);
  const maxBirthDate = new Date().toISOString().slice(0, 10);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const optional = (name: ProfileField) => String(data.get(name) ?? "").trim() || null;
    const payload: StudentProfilePayload = {
      name: String(data.get("name") ?? "").trim(),
      phone: optional("phone"),
      address: optional("address"),
      dateOfBirth: optional("dateOfBirth"),
    };
    const errors: FieldErrors = {};
    if (!payload.name || payload.name.length > 100) errors.name = t.profileNameInvalid;
    if (payload.phone && !/^[+0-9 ()-]{7,20}$/.test(payload.phone)) {
      errors.phone = t.profilePhoneInvalid;
    }
    if (payload.address && payload.address.length > 255) errors.address = t.profileAddressInvalid;
    const birthInput = form.elements.namedItem("dateOfBirth");
    const birthDate = payload.dateOfBirth ? new Date(`${payload.dateOfBirth}T00:00:00.000Z`) : null;
    if (
      (birthInput instanceof HTMLInputElement && birthInput.validity.badInput) ||
      (payload.dateOfBirth &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(payload.dateOfBirth) ||
          !birthDate ||
          !Number.isFinite(birthDate.getTime()) ||
          birthDate.toISOString().slice(0, 10) !== payload.dateOfBirth ||
          payload.dateOfBirth > maxBirthDate))
    )
      errors.dateOfBirth = t.profileBirthDateInvalid;
    action.clearError();
    setFieldErrors(errors);
    const invalid = fields.find((field) => errors[field]);
    if (invalid) {
      const input = form.elements.namedItem(invalid);
      if (input instanceof HTMLElement) input.focus();
      return;
    }
    inFlight.current = true;
    await action.execute(() => adminService.updateCurrentStudent(payload), {
      fallbackMessage: t.profileError,
      successMessage: t.profileSaved,
      onSuccess: (response) => {
        const session = getAuthSession();
        if (!session || session.user.id !== response.data.id) return;
        client.setQueryData(queryKeys.auth.me, response);
        saveAuthSession({ ...session, user: { ...session.user, name: response.data.name } });
        setVersion((current) => current + 1);
      },
      onError: (_message, error) => {
        if (!(error instanceof HttpError) || error.status >= 500) return;
        const serverErrors: FieldErrors = {};
        for (const field of fields) {
          const message = error.fields?.[field]?.find((value) => value.trim());
          if (message) serverErrors[field] = message;
        }
        setFieldErrors(serverErrors);
      },
    });
    inFlight.current = false;
  }

  return {
    submit,
    version,
    maxBirthDate,
    fieldErrors,
    isSaving: action.isLoading,
    actionError: action.error,
    clearFieldError: (field: ProfileField) => {
      action.clearError();
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    },
  };
}
