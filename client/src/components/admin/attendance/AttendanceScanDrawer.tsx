"use client";

import { AttendanceCameraScanner } from "@/components/admin/attendance/AttendanceCameraScanner";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Input } from "@/components/ui/Input";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import type { useAttendanceWorkspace } from "@/hooks/attendance/useAttendanceWorkspace";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { attendanceMessages } from "@/i18n/attendance-messages";
import type { AttendanceDirection } from "@/types/attendance";

export function AttendanceScanDrawer({
  open,
  onClose,
  eventName,
  state,
  directionOptions,
}: {
  open: boolean;
  onClose: () => void;
  eventName: string;
  state: ReturnType<typeof useAttendanceWorkspace>;
  directionOptions: { value: string; label: string }[];
}) {
  const { locale } = useAdminTranslations();
  const t = attendanceMessages[locale];

  return (
    <OpsDetailDrawer
      open={open}
      onClose={onClose}
      title={t.scanBarcode}
      subtitle={eventName}
      storageKey="ops.drawer.attendanceScan.width"
      fullWidthOnMobile
      footer={
        <Button
          onClick={() => void state.barcode.submitManual()}
          disabled={!state.barcode.value.trim()}
          loading={state.submittingScan}
          className="w-full"
        >
          {t.submit}
        </Button>
      }
    >
      <p className="text-sm leading-6 text-[#66758a]">{t.scannerReady}</p>
      <Input
        ref={state.barcode.attachInput}
        aria-label={t.studentCode}
        autoComplete="off"
        disabled={state.submittingScan}
        value={state.barcode.value}
        onChange={state.barcode.onChange}
        onKeyDown={state.barcode.onKeyDown}
        placeholder={t.enterCode}
        className="mt-4 !h-11 font-mono !text-base font-semibold"
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <CustomSelect
          ariaLabel={t.direction}
          placeholder={t.direction}
          value={state.direction}
          onChange={(value) => state.setDirection(value as AttendanceDirection)}
          options={directionOptions}
        />
        <CustomSelect
          ariaLabel={t.result}
          placeholder={t.result}
          value={state.attendanceStatus}
          onChange={(value) => state.setAttendanceStatus(value as "ATTENDED" | "LATE")}
          options={[
            { value: "ATTENDED", label: t.attended },
            { value: "LATE", label: t.late },
          ]}
        />
      </div>
      <AttendanceCameraScanner
        disabled={state.submittingScan}
        errorText={t.cameraError}
        openLabel={t.openCamera}
        stopLabel={t.stopCamera}
        scanningLabel={t.cameraScanning}
        onScan={(code) => state.submitScan(code, "STAFF_BARCODE")}
      />
      <p className="mt-3 text-xs text-[#718096]">{t.manualEnterHint}</p>
    </OpsDetailDrawer>
  );
}
