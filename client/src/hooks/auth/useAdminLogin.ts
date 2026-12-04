"use client";

import { useRouter } from "next/navigation";
import { useRef, type FormEvent } from "react";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import { useApi } from "@/hooks/api/useApi";
import { saveAuthSession } from "@/lib/auth-storage";
import { loginAdmin } from "@/services/auth";

export function useAdminLogin() {
  const router = useRouter();
  const { message } = useLanguage();
  const { execute, isLoading: isSubmitting, error } = useApi();
  const inFlight = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    inFlight.current = true;

    const session = await execute(() => loginAdmin(email, password), {
      fallbackMessage: message.admin.loginError,
      successMessage: message.admin.loginSuccess,
      onSuccess: (result) => {
        saveAuthSession(result);
        router.replace("/admin/dashboard");
      },
    });

    // Keep the successful form locked until navigation completes.
    if (!session) inFlight.current = false;
  }

  return { error, handleSubmit, isSubmitting };
}
