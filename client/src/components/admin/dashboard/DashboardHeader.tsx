"use client";

import { Building2, Globe2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { useDashboardText } from "@/hooks/dashboard/useDashboardText";

export function DashboardHeader({
  isGlobal,
  facultyName,
  semesterId,
  semesterOptions,
  onSemesterChange,
  permissionCount,
  onOpenPermissions,
}: {
  isGlobal: boolean;
  facultyName?: string;
  semesterId: string;
  semesterOptions: Array<{ value: string; label: string }>;
  onSemesterChange: (value: string) => void;
  permissionCount: number;
  onOpenPermissions: () => void;
}) {
  const { t } = useDashboardText();
  const ScopeIcon = isGlobal ? Globe2 : Building2;
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#edf4fc] px-3 py-1.5 text-xs font-semibold text-[#154a9b]">
            <ScopeIcon size={14} className="shrink-0" />
            <span className="truncate">{isGlobal ? t.scopeGlobal : facultyName}</span>
          </span>
          {isGlobal && facultyName ? (
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#edf4fc] px-3 py-1.5 text-sm font-semibold text-[#154a9b]">
              <Building2 size={15} className="shrink-0" />
              <span className="truncate">{facultyName}</span>
            </span>
          ) : null}
        </div>
        <h1 className="mt-2.5 text-2xl font-bold tracking-[-.02em] text-[#102a50] sm:text-[28px]">
          {t.operationsOverview}
        </h1>
        <p className="mt-1 text-sm text-[#66758a]">{t.operationsSubtitle}</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <CustomSelect
          className="w-full sm:w-48"
          value={semesterId}
          onChange={onSemesterChange}
          placeholder={t.semester}
          options={semesterOptions}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={onOpenPermissions}
          className="h-10 rounded-xl px-3.5 text-sm font-semibold text-[#40546f]"
        >
          <KeyRound size={16} />
          {permissionCount} {t.permissions}
        </Button>
      </div>
    </header>
  );
}
