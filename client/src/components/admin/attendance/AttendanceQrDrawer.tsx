"use client";

import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import type { useAttendanceWorkspace } from "@/hooks/attendance/useAttendanceWorkspace";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { attendanceMessages } from "@/i18n/attendance-messages";
import type { AttendanceDirection } from "@/types/attendance";

export function AttendanceQrDrawer({
  open,
  onClose,
  eventName,
  state,
  directionOptions,
  canManageSession,
}: {
  open: boolean;
  onClose: () => void;
  eventName: string;
  state: ReturnType<typeof useAttendanceWorkspace>;
  directionOptions: { value: string; label: string }[];
  canManageSession: boolean;
}) {
  const { locale } = useAdminTranslations();
  const t = attendanceMessages[locale];
  const session = state.sessionQuery.data;
  const ended = state.attendanceWindow === "ENDED";

  return (
    <OpsDetailDrawer
      open={open}
      onClose={onClose}
      title={t.session}
      subtitle={eventName}
      storageKey="ops.drawer.attendanceQr.width"
      fullWidthOnMobile
      footer={
        canManageSession ? (
          <Button
            onClick={() => void (session ? state.closeSession() : state.openSession())}
            disabled={ended && !session}
            loading={state.openingSession || state.closingSession}
            variant={session ? "danger" : "primary"}
            className="w-full"
          >
            {session ? t.closeSession : state.openingSession ? t.getLocation : t.openSession}
          </Button>
        ) : undefined
      }
    >
      <CustomSelect
        ariaLabel={t.direction}
        placeholder={t.direction}
        value={state.direction}
        disabled={!canManageSession || Boolean(session)}
        onChange={(value) => state.setDirection(value as AttendanceDirection)}
        options={directionOptions}
      />
      {session && state.qrImage && state.attendanceWindow === "OPEN" ? (
        <div className="mt-4 text-center">
          <img src={state.qrImage} alt={t.qrAlt} className="mx-auto w-full max-w-md rounded-xl" />
          <p className="mt-2 text-xs text-[#66758a]">
            {t.qrRefresh}:{" "}
            {state.qrSecondsRemaining === null ? "—" : `${state.qrSecondsRemaining}s`}
          </p>
        </div>
      ) : null}
    </OpsDetailDrawer>
  );
}
