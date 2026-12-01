"use client";

import { useMemo } from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { StatusTag, type StatusTagTone } from "@/components/ui/StatusTag";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { ColumnDef } from "@/hooks/ui/useColumns";
import { formatDate } from "@/lib/event-form";
import type { EventRegistration } from "@/types/events";

const PARTICIPATION_TONE: Record<EventRegistration["participationStatus"], StatusTagTone> = {
  UPCOMING: "warning",
  ATTENDED: "success",
  ABSENT: "danger",
  CANCELLED: "neutral",
};

export function useRegistrationColumns({
  onCancel,
  disabled,
}: {
  onCancel: (item: EventRegistration) => void;
  disabled: boolean;
}) {
  const { t, locale } = useAdminTranslations();
  return useMemo<ColumnDef<EventRegistration>[]>(
    () => [
      {
        key: "studentCode",
        title: t.studentCode,
        width: 120,
        render: (item) => (
          <span className="font-semibold text-[#154a9b]">{item.student.studentCode}</span>
        ),
      },
      {
        key: "student",
        title: t.fullName,
        minWidth: 200,
        render: (item) => (
          <div>
            <p className="font-semibold text-[#102a50]">{item.student.user.name}</p>
            <p className="text-xs text-[#66758a]">{item.student.user.email}</p>
          </div>
        ),
      },
      {
        key: "participationStatus",
        title: t.registrationStatus,
        width: 130,
        render: (item) => (
          <StatusTag tone={PARTICIPATION_TONE[item.participationStatus]}>
            {t[item.participationStatus]}
          </StatusTag>
        ),
      },
      {
        key: "registeredAt",
        title: t.registeredAt,
        minWidth: 150,
        render: (item) => formatDate(item.registeredAt, locale),
      },
      {
        key: "actions",
        title: t.actions,
        width: 80,
        align: "center",
        sticky: "right",
        render: (item) =>
          item.status === "REGISTERED" ? (
            <IconButton
              label={t.cancel}
              tone="danger"
              disabled={disabled}
              onClick={() => onCancel(item)}
            >
              <X size={16} />
            </IconButton>
          ) : null,
      },
    ],
    [t, locale, onCancel, disabled],
  );
}
