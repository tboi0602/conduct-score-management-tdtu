"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { UnitedKingdomFlag, VietnamFlag } from "@/components/i18n/LanguageFlags";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { adminMessages } from "@/i18n/admin-messages";
import type { Locale } from "@/i18n";

const options: Array<{ value: Locale; code: string; flag: ReactNode }> = [
  { value: "vi", code: "VI", flag: <VietnamFlag /> },
  { value: "en", code: "EN", flag: <UnitedKingdomFlag /> },
];

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = options.find((option) => option.value === locale) ?? options[0];

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block">
      <IconButton
        label={adminMessages[locale].switchLanguage}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="!h-8 !w-9 !rounded-md !border-white/15 !bg-white/10 hover:!border-white/30 hover:!bg-white/20"
      >
        <span className="overflow-hidden rounded-[2px] border border-black/10 shadow-sm">
          {current.flag}
        </span>
      </IconButton>

      {open ? (
        <div
          role="listbox"
          aria-label={adminMessages[locale].switchLanguage}
          className={`absolute z-50 min-w-[84px] rounded-md border border-[#d6e1f0] bg-white p-1 shadow-lg shadow-[#154a9b]/15 ${
            compact ? "left-full top-0 ml-2" : "right-0 mt-1.5"
          }`}
        >
          {options.map((option) => {
            const selected = locale === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                variant="ghost"
                size="sm"
                onClick={() => {
                  setLocale(option.value);
                  setOpen(false);
                }}
                className={`!h-7 !w-full !justify-start !gap-2 !rounded !px-2 text-xs font-semibold ${
                  selected ? "!bg-[#eef4fc] !text-[#154a9b]" : "!text-[#334155] hover:!bg-[#f4f7fb]"
                }`}
              >
                <span className="overflow-hidden rounded-[2px] border border-black/10 shadow-sm">
                  {option.flag}
                </span>
                <span>{option.code}</span>
              </Button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
