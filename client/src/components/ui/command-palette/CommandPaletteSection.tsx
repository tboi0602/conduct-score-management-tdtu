"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
} from "@/components/ui/command-palette/types";

export function CommandPaletteSection({
  group,
  offset,
  activeIndex,
  onHover,
  onSelect,
}: {
  group: CommandPaletteGroup;
  offset: number;
  activeIndex: number;
  onHover: (index: number) => void;
  onSelect: (item: CommandPaletteItem) => void;
}) {
  return (
    <div className="pb-2">
      <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-[#6b7f9c]">
        {group.title}
      </p>
      <div className="grid gap-1">
        {group.items.map((item, itemIndex) => {
          const index = offset + itemIndex;
          const active = index === activeIndex;
          return (
            <Button
              key={item.key}
              type="button"
              variant="ghost"
              onClick={() => onSelect(item)}
              onMouseEnter={() => onHover(index)}
              className={`!flex !min-h-10 !w-full !items-center !justify-between !rounded-lg !px-3 !py-1.5 !text-left !text-sm !font-medium ${
                active ? "!bg-[#edf4fc] !text-[#154a9b]" : "!text-[#263b58] hover:!bg-[#f5f8fc]"
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate">{item.label}</span>
                {item.description ? (
                  <span className="block truncate text-xs font-normal text-[#6b7f9c]">
                    {item.description}
                  </span>
                ) : null}
              </span>
              <span className="ml-3 flex shrink-0 items-center gap-2 text-xs text-[#6b7f9c]">
                <span className="hidden sm:inline">{item.hint}</span>
                <ArrowRight size={14} className={active ? "text-[#154a9b]" : "opacity-40"} />
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
