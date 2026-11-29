"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CommandPalette } from "@/components/ui/command-palette/CommandPalette";
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
} from "@/components/ui/command-palette/types";
import { useCommandPaletteHotkey } from "@/hooks/shared/useCommandPaletteHotkey";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import { useAdminSearchPages } from "@/hooks/layout/useAdminSearchPages";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { useStudentQuickSearch } from "@/hooks/users/useStudentQuickSearch";
import { permissionGroupLabels } from "@/i18n/admin-messages";

export function GlobalSearch({ collapsed = false }: { collapsed?: boolean }) {
  const router = useRouter();
  const { can } = useAdminAccess();
  const { t, locale } = useAdminTranslations();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const pages = useAdminSearchPages();

  const pageResults = useMemo<CommandPaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const matchedPages = q
      ? pages.filter(
          (item) => item.label.toLowerCase().includes(q) || item.href.toLowerCase().includes(q),
        )
      : pages;
    return matchedPages.map((item) => ({
      key: item.href,
      href: item.href,
      label: item.label,
      hint: t.screenLabel,
    }));
  }, [pages, query, t.screenLabel]);

  // Each student found is offered twice: their conduct score detail and the student list.
  const canOpenConductScores = can("conduct-score.read");
  const conductScoreLabel = permissionGroupLabels[locale]["conduct-score"];
  const { students, isSearching } = useStudentQuickSearch(query, open);

  const conductScoreResults = useMemo<CommandPaletteItem[]>(
    () =>
      canOpenConductScores
        ? students.map((user) => ({
            key: `conduct-score-${user.id}`,
            href: `/admin/conduct-scores/${user.student.id}`,
            label: user.name,
            description: user.student.class?.code ?? user.email,
            hint: user.student.studentCode,
          }))
        : [],
    [canOpenConductScores, students],
  );

  const studentListResults = useMemo<CommandPaletteItem[]>(
    () =>
      students.map((user) => ({
        key: `student-${user.id}`,
        href: `/admin/users/students?search=${encodeURIComponent(user.student.studentCode)}`,
        label: user.name,
        description: user.student.class?.code ?? user.email,
        hint: user.student.studentCode,
      })),
    [students],
  );

  const groups = useMemo<CommandPaletteGroup[]>(
    () => [
      { key: "pages", title: t.screenLabel, items: pageResults },
      { key: "conduct-scores", title: conductScoreLabel, items: conductScoreResults },
      { key: "students", title: t.navStudents, items: studentListResults },
    ],
    [
      conductScoreLabel,
      conductScoreResults,
      pageResults,
      studentListResults,
      t.navStudents,
      t.screenLabel,
    ],
  );

  const openPalette = useCallback(() => setOpen(true), []);
  const closePalette = useCallback(() => setOpen(false), []);
  // The search is hidden while the sidebar is collapsed, so the shortcut is disabled too.
  useCommandPaletteHotkey(openPalette, !collapsed);

  const navigateTo = (item: CommandPaletteItem) => {
    router.push(item.href);
    setOpen(false);
    setQuery("");
  };

  if (collapsed) return null;

  return (
    <>
      <div className="px-1 pb-3">
        <Button
          type="button"
          variant="ghost"
          onClick={openPalette}
          className="!flex !h-9 !w-full !items-center !justify-between !rounded-lg !border !border-white/20 !bg-white/10 !px-3 !text-white transition hover:!border-white/40 hover:!bg-white/15"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search size={15} className="shrink-0 text-white/80" />
            <span className="truncate text-xs font-normal text-white/75">
              {t.globalSearchPlaceholder}
            </span>
          </span>
          <kbd className="ml-2 shrink-0 rounded border border-white/25 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/90">
            Ctrl K
          </kbd>
        </Button>
      </div>

      <CommandPalette
        open={open}
        onClose={closePalette}
        query={query}
        onQueryChange={setQuery}
        groups={groups}
        isSearching={isSearching}
        onSelect={navigateTo}
        labels={{
          placeholder: t.globalSearchPlaceholder,
          close: t.close,
          loading: t.loading,
          empty: t.noData,
        }}
      />
    </>
  );
}
