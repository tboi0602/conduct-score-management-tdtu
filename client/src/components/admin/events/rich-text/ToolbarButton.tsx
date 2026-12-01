import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/IconButton";

export function ToolbarButton({
  label,
  active = false,
  children,
  disabled,
  onClick,
}: {
  label: string;
  active?: boolean;
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <IconButton
      label={label}
      tone={active ? "brand" : "neutral"}
      className="!h-8 !w-8 !rounded-lg"
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </IconButton>
  );
}
