"use client";

import { useMemo } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { formatDate, organizerLabel, semesterLabel } from "@/lib/event-form";
import type { ManagedEvent } from "@/types/events";

export function useEventsColumns({
  status,
  onStatusChange,
  deliveryMode,
  onDeliveryModeChange,
  criteriaId,
  criteriaOptions,
  onCriteriaChange,
  semesterId,
  semesterOptions,
  onSemesterChange,
  organizerId,
  organizerOptions,
  onOrganizerChange,
  onEdit,
  onDelete,
}: {
  status: string;
  onStatusChange: (value: string) => void;
  deliveryMode: string;
  onDeliveryModeChange: (value: string) => void;
  criteriaId: string;
  criteriaOptions: Array<{ value: string; label: string }>;
  onCriteriaChange: (value: string) => void;
  semesterId: string;
  semesterOptions: Array<{ value: string; label: string }>;
  onSemesterChange: (value: string) => void;
  organizerId: string;
  organizerOptions: Array<{ value: string; label: string }>;
  onOrganizerChange: (value: string) => void;
  onEdit: (event: ManagedEvent) => void;
  onDelete: (event: ManagedEvent) => void;
}) {
  const { t, locale } = useAdminTranslations();
  const { can } = useAdminAccess();

  const canUpdate = can("event.update");
  const canDelete = can("event.delete");

  const columnDefs = useMemo<ColumnDef<ManagedEvent>[]>(
    () => [
    {
      key: "name",
      title: t.eventName,
      width: 220,
      sticky: "left",
      render: (event) => (
        <span className="block w-[200px] truncate font-semibold text-[#102a50]" title={event.name}>
          {event.name}
        </span>
      ),
    },
    {
      key: "status",
      title: t.status,
      width: 130,
      filter: {
        value: status,
        options: [
          { value: "UPCOMING", label: t.UPCOMING },
          { value: "ONGOING", label: t.ONGOING },
          { value: "COMPLETED", label: t.COMPLETED },
        ],
        onChange: onStatusChange,
      },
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
      key: "registeredCount",
      title: t.registrations,
      width: 100,
      align: "center",
      render: (event) =>
        event.deliveryMode === "OFFLINE"
          ? `${event.registeredCount}${event.capacity === null ? "" : `/${event.capacity}`}`
          : "—",
    },
    {
      key: "deliveryMode",
      title: t.deliveryMode,
      width: 110,
      filter: {
        value: deliveryMode,
        options: [
          { value: "OFFLINE", label: t.OFFLINE },
          { value: "ONLINE", label: t.ONLINE },
        ],
        onChange: onDeliveryModeChange,
      },
      render: (event) => t[event.deliveryMode],
    },
    {
      key: "organizer",
      title: t.organizer,
      width: 180,
      filter: {
        value: organizerId,
        options: organizerOptions,
        onChange: onOrganizerChange,
      },
      render: (event) => {
        const label = event.organizer ? organizerLabel(event.organizer) : "TDTU";
        return (
          <span className="block w-[160px] truncate text-[#66758a]" title={label}>
            {label}
          </span>
        );
      },
    },
    {
      key: "semester",
      title: t.semester,
      minWidth: 130,
      filter: {
        value: semesterId,
        options: semesterOptions,
        onChange: onSemesterChange,
      },
      render: (event) => semesterLabel(event.semester, t),
    },
    {
      key: "location",
      title: t.location,
      minWidth: 140,
      render: (event) => (
        <span className="block max-w-[160px] truncate" title={event.location || t.locationPending}>
          {event.location || t.locationPending}
        </span>
      ),
    },
    {
      key: "criteria",
      title: t.criterion,
      width: 200,
      filter: {
        value: criteriaId,
        options: criteriaOptions,
        onChange: onCriteriaChange,
      },
      render: (event) => (
        <span className="block w-[180px] truncate" title={event.criteria.title}>
          {event.criteria.title}
        </span>
      ),
    },
    {
      key: "actions",
      title: t.actions,
      width: 96,
      align: "right",
      sticky: "right",
      render: (event) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {canUpdate ? (
            <IconButton
              label={t.edit}
              tone="brand"
              className="!h-7 !w-7 !rounded-lg"
              onClick={() => onEdit(event)}
            >
              <Pencil size={13} />
            </IconButton>
          ) : null}
          {canDelete ? (
            <IconButton
              label={t.delete}
              tone="danger"
              className="!h-7 !w-7 !rounded-lg"
              onClick={() => onDelete(event)}
            >
              <Trash2 size={13} />
            </IconButton>
          ) : null}
        </div>
      ),
    },
  ],
  [
    canDelete,
    canUpdate,
    criteriaId,
    criteriaOptions,
    deliveryMode,
    locale,
    onCriteriaChange,
    onDelete,
    onDeliveryModeChange,
    onEdit,
    onOrganizerChange,
    onSemesterChange,
    onStatusChange,
    organizerId,
    organizerOptions,
    semesterId,
    semesterOptions,
    status,
    t,
  ],
  );

  return useColumns(columnDefs, "sheet.columns.events");
}
