"use client";

import { SearchableCombobox } from "@/components/ui/SearchableCombobox";
import { useEventOrganizerOptions } from "@/hooks/events/useEventOptions";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { organizerLabel } from "@/lib/event-form";
import type { OrganizingUnit } from "@/types/events";

export function EventOrganizerSelect({
  selected,
  onChange,
  disabled,
  facultyId,
  placeholder,
}: {
  selected: OrganizingUnit | null;
  onChange: (unit: OrganizingUnit | null) => void;
  disabled?: boolean;
  facultyId?: string;
  placeholder?: string;
}) {
  const { t } = useAdminTranslations();
  const { search, setSearch, query, items } = useEventOrganizerOptions(
    selected,
    onChange,
    facultyId,
  );
  return (
    <div>
      <input type="hidden" name="organizerId" value={selected?.id ?? ""} />
      <SearchableCombobox
        selected={selected ? { value: selected.id, label: organizerLabel(selected) } : null}
        search={search}
        onSearchChange={setSearch}
        onSelect={(opt) => onChange(items.find((item) => item.id === opt?.value) ?? null)}
        options={items.map((item) => ({ value: item.id, label: organizerLabel(item) }))}
        placeholder={placeholder ?? t.selectOrganizer}
        ariaLabel={t.organizer}
        clearLabel={t.clearFilter}
        retryLabel={t.retry}
        loadingLabel={t.loading}
        emptyMessage={t.noOptions}
        minimumCharactersMessage=""
        minimumSearchLength={0}
        loading={query.isLoading || query.isFetching}
        disabled={disabled}
      />
    </div>
  );
}
