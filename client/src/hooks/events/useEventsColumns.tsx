"use client";

import { Eye, Pencil, ScanLine, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { IconButton } from "@/components/ui/IconButton";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { formatDate, organizerLabel, semesterLabel } from "@/lib/event-form";
import type { ConductEvent } from "@/types/events";

export function useEventsColumns({
  onView,
  onEdit,
  onDelete,
}: {
  onView: (event: ConductEvent) => void;
  onEdit: (event: ConductEvent) => void;
  onDelete: (event: ConductEvent) => void;
}) {
  const { t, locale } = useAdminTranslations();
  const { can } = useAdminAccess();
  const router = useRouter();

  const columnDefs: ColumnDef<ConductEvent>[] = [
    {
      key: "name",
      title: t.eventName,
      minWidth: 240,
      render: (event) => (
        <div>
          <p className="font-semibold text-[#102a50]">{event.name}</p>
          <p className="text-xs text-[#66758a]">
            {event.organizer ? organizerLabel(event.organizer) : "TDTU"}
          </p>
        </div>
      ),
    },
    {
      key: "semester",
      title: t.semester,
      minWidth: 140,
      render: (event) => semesterLabel(event.semester, t),
    },
    {
      key: "timeStart",
      title: t.timeStart,
      minWidth: 160,
      render: (event) => formatDate(event.timeStart, locale),
    },
    {
      key: "points",
      title: t.points,
      width: 90,
      align: "center",
      render: (event) => event.points,
    },
    {
      key: "status",
      title: t.status,
      width: 130,
      render: (event) => {
        const now = Date.now();
        const start = new Date(event.timeStart).getTime();
        const end = new Date(event.timeEnd).getTime();
        if (now < start) {
          return <span className="text-xs font-bold text-amber-700">{t.UPCOMING}</span>;
        }
        if (now <= end) {
          return <span className="text-xs font-bold text-[#154a9b]">{t.ONGOING}</span>;
        }
        return <span className="text-xs font-bold text-emerald-700">{t.COMPLETED}</span>;
      },
    },
    {
      key: "actions",
      title: t.actions,
      width: 190,
      align: "right",
      sticky: "right",
      render: (event) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <IconButton label={t.view} onClick={() => onView(event)}>
            <Eye size={15} />
          </IconButton>
          {event.deliveryMode === "OFFLINE" && can("event-registration.manage") ? (
            <IconButton
              label={t.registrations}
              tone="brand"
              onClick={() => router.push(`/admin/events/${event.id}/registrations`)}
            >
              <Users size={15} />
            </IconButton>
          ) : null}
          {can("attendance.read") ? (
            <IconButton
              label={t.attendance}
              tone="brand"
              onClick={() => router.push(`/admin/attendance/${event.id}`)}
            >
              <ScanLine size={15} />
            </IconButton>
          ) : null}
          {can("event.update") ? (
            <IconButton label={t.edit} tone="brand" onClick={() => onEdit(event)}>
              <Pencil size={15} />
            </IconButton>
          ) : null}
          {can("event.delete") ? (
            <IconButton label={t.delete} tone="danger" onClick={() => onDelete(event)}>
              <Trash2 size={15} />
            </IconButton>
          ) : null}
        </div>
      ),
    },
  ];

  return useColumns(columnDefs, "sheet.columns.events");
}
