import type { StatusTagTone } from "@/components/ui/StatusTag";
import type { studentEventMessages } from "@/i18n/student-event-messages";
import type { PublicEvent } from "@/types/events";

type Messages = (typeof studentEventMessages)["vi"] | (typeof studentEventMessages)["en"];

/** Label and colour of the personal status shown on a student event card. */
export function studentEventStatus(
  event: PublicEvent,
  participation: string | undefined,
  now: number,
  t: Messages,
): { label: string; tone: StatusTagTone } {
  if (participation === "ATTENDED") return { label: t.attended, tone: "success" };
  if (participation === "ABSENT") return { label: t.absent, tone: "danger" };
  if (participation === "CANCELLED") return { label: t.cancelled, tone: "neutral" };

  if (event.deliveryMode === "ONLINE") {
    if (event.attendanceConfirmed) return { label: t.onlineAttendanceConfirmed, tone: "success" };
    if (now < new Date(event.timeStart).getTime())
      return { label: t.googleFormNotOpen, tone: "warning" };
    if (now >= new Date(event.timeEnd).getTime()) return { label: t.eventEnded, tone: "neutral" };
    if (event.googleFormUrl) return { label: t.openGoogleForm, tone: "info" };
    return { label: t.googleFormNotConfigured, tone: "neutral" };
  }

  if (event.registrationStatus === "REGISTERED") return { label: t.registered, tone: "success" };
  if (event.registrationStart && now < new Date(event.registrationStart).getTime())
    return { label: t.registrationPending, tone: "warning" };
  if (event.registrationOpen) return { label: t.registrationOpen, tone: "info" };
  return { label: t.registrationClosed, tone: "danger" };
}
