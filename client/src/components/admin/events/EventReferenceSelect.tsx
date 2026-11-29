"use client";

import { SearchableCombobox } from "@/components/ui/SearchableCombobox";
import { useEventOptions, type EventReference } from "@/hooks/events/useEventOptions";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import { semesterLabel } from "@/lib/event-form";

export function EventReferenceSelect({
  kind,
  selected,
  onChange,
  placeholder,
  name,
  disabled = false,
}: {
  kind: "criteria" | "semesters";
  selected: EventReference | null;
  onChange: (item: EventReference | null) => void;
  placeholder: string;
  name?: string;
  disabled?: boolean;
  showSearch?: boolean;
}) {
  const { t } = useAdminTranslations();
  const query = useEventOptions(kind);
  const records = query.data?.data ?? [];
  const options =
    selected && !records.some((item) => item.id === selected.id) ? [selected, ...records] : records;
  const toOption = (item: EventReference) => ({
    value: item.id,
    label: "title" in item ? item.title : semesterLabel(item, t),
  });

  return (
    <div>
      {name ? <input type="hidden" name={name} value={selected?.id ?? ""} /> : null}
      <SearchableCombobox
        selected={selected ? toOption(selected) : null}
        search={query.search}
        onSearchChange={query.setSearch}
        onSelect={(opt) => onChange(options.find((item) => item.id === opt?.value) ?? null)}
        options={options.map(toOption)}
        placeholder={placeholder}
        ariaLabel={kind === "criteria" ? t.criterion : t.semester}
        clearLabel={t.clearFilter}
        retryLabel={t.retry}
        loadingLabel={t.loading}
        emptyMessage={
          query.search ? t.noOptions : kind === "criteria" ? t.noCriteriaOptions : t.noSemesters
        }
        minimumCharactersMessage=""
        minimumSearchLength={0}
        loading={query.isFetching}
        disabled={disabled}
      />
    </div>
  );
}
