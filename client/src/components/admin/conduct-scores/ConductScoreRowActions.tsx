"use client";

import { LockKeyhole, PencilLine, RotateCcw } from "lucide-react";
import type { ConductScoreQuickActionType } from "@/components/admin/conduct-scores/ConductScoreQuickAction";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { IconButton } from "@/components/ui/IconButton";
import { conductScoreMessages } from "@/i18n/conduct-score-messages";
import type { ConductScoreListItem } from "@/types/conduct-score";

export function ConductScoreRowActions({
  item,
  permissions,
  disabled,
  onAction,
}: {
  item: ConductScoreListItem;
  permissions: Record<ConductScoreQuickActionType, boolean>;
  disabled: boolean;
  onAction: (type: ConductScoreQuickActionType) => void;
}) {
  const { locale } = useLanguage();
  const t = conductScoreMessages[locale];
  const isFinal = item.score?.status === "FINAL";
  const actions = [
    { type: "adjust", label: t.adjustment, Icon: PencilLine, show: !isFinal },
    {
      type: "finalize",
      label: t.finalize,
      Icon: LockKeyhole,
      show: !isFinal && Boolean(item.score),
    },
    { type: "reopen", label: t.reopen, Icon: RotateCcw, show: isFinal },
  ] as const;
  return (
    <div className="flex justify-end gap-1">
      {actions
        .filter((action) => action.show && permissions[action.type])
        .map(({ type, label, Icon }) => (
          <IconButton
            key={type}
            label={`${label} · ${item.student.user.name}`}
            tone="brand"
            className="!h-7 !w-7 !rounded-lg"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              onAction(type);
            }}
          >
            <Icon size={14} />
          </IconButton>
        ))}
    </div>
  );
}
