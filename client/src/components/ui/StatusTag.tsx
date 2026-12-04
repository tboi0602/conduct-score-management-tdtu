import type { ReactNode } from "react";

export type StatusTagTone = "info" | "success" | "warning" | "danger" | "neutral";

const TONE_CLASS: Record<StatusTagTone, string> = {
  info: "border-blue-200 bg-blue-50 text-[#154a9b]",
  success: "border-green-200 bg-green-50 text-green-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  danger: "border-red-200 bg-red-50 text-[#b72e3f]",
  neutral: "border-slate-200 bg-slate-100 text-[#52647d]",
};

export function StatusTag({
  tone = "neutral",
  children,
}: {
  tone?: StatusTagTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold ${TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}
