import type { ReactNode } from "react";

import { Button } from "@/components/ui/Button";

export function StatCard({
  label,
  value,
  footer,
  active = false,
  onClick,
}: {
  label: string;
  value: ReactNode;
  footer?: ReactNode;
  active?: boolean;
  /** Makes the card a quick filter. */
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="block text-xs font-semibold text-[#66758a]">{label}</span>
      <span className="mt-1 block text-2xl font-bold tabular-nums text-[#102a50]">{value}</span>
      {footer ? <span className="mt-1 block text-xs text-[#66758a]">{footer}</span> : null}
    </>
  );
  const frame = `rounded-xl border px-4 py-3 ${
    active ? "border-[#154a9b] bg-[#edf4fc]" : "border-[#dce4ef] bg-white"
  }`;
  if (!onClick) return <div className={frame}>{content}</div>;
  return (
    <Button
      variant="ghost"
      aria-pressed={active}
      onClick={onClick}
      className={`!block !h-auto !text-left ${frame}`}
    >
      {content}
    </Button>
  );
}
