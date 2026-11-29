import type { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { UserPayload } from "@/types/admin";

type AdminTranslations = ReturnType<typeof useAdminTranslations>["t"];

/** Builds the create/update payload from the user form for the given management mode. */
export function buildUserPayload(form: FormData, mode?: "STUDENT" | "STAFF"): UserPayload {
  const password = String(form.get("password") ?? "");
  const formRoleIds = form.getAll("roleIds").map(String);
  return {
    email:
      mode === "STAFF"
        ? String(form.get("email") ?? "")
            .trim()
            .toLowerCase()
        : String(form.get("email") ?? "").trim(),
    name: String(form.get("name") ?? "").trim(),
    roleIds: formRoleIds,
    ...(mode !== "STAFF"
      ? {
          studentCode: String(form.get("studentCode") ?? "") || null,
          classId: String(form.get("classId") ?? "") || null,
        }
      : {}),
    ...(!mode || mode === "STAFF"
      ? { primaryFacultyId: String(form.get("primaryFacultyId") ?? "") || null }
      : {}),
    ...(password ? { password } : {}),
  };
}

/** Maps known staff API error codes to the form field and message they belong to. */
export function staffFieldErrorsByCode(
  t: AdminTranslations,
): Record<string, { field: string; message: string }> {
  return {
    STAFF_EMAIL_INVALID: { field: "email", message: t.staffEmailInvalid },
    STAFF_PASSWORD_REQUIRED: { field: "password", message: t.passwordRequired },
    STAFF_ROLE_INVALID: { field: "roleIds", message: t.staffRoleRequired },
    STAFF_FACULTY_REQUIRED: {
      field: "primaryFacultyId",
      message: t.staffFacultyRequired,
    },
    STAFF_FACULTY_NOT_FOUND: {
      field: "primaryFacultyId",
      message: t.staffFacultyRequired,
    },
    USER_ALREADY_EXISTS: { field: "email", message: t.emailAlreadyExists },
  };
}
