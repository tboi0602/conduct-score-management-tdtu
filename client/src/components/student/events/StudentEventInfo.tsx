import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function StudentEventInfo({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-[#e1e8f0] bg-white p-3">
      <Icon size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-[#154a9b]" />
      <div className="min-w-0">
        <dt className="text-xs font-semibold text-[#718096]">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-bold text-[#263b58]">{children}</dd>
      </div>
    </div>
  );
}
