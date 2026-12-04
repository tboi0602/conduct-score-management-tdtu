"use client";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { SearchableCombobox } from "@/components/ui/SearchableCombobox";
import type { StudentEventSearchValues } from "@/hooks/events/useStudentEventFilters";
import type { useStudentEvents } from "@/hooks/events/useStudentEvents";
import { organizerLabel } from "@/lib/event-form";
import type { CheckInMode, EventDeliveryMode, StudentEventFilters } from "@/types/events";

export function StudentEventFilters({
  state,
  values,
  onChange,
}: {
  state: ReturnType<typeof useStudentEvents>;
  values: StudentEventSearchValues;
  onChange: (values: Partial<StudentEventSearchValues>) => void;
}) {
  const { t } = state;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#66758a]">{t.eventStatus}</p>
        <CustomSelect
          ariaLabel={t.eventStatus}
          value={values.status ?? ""}
          placeholder={t.allStatuses}
          onChange={(value) =>
            onChange({ status: (value || undefined) as StudentEventFilters["status"] })
          }
          options={[
            { value: "", label: t.allStatuses },
            { value: "UPCOMING", label: t.upcoming },
            { value: "ONGOING", label: t.ongoing },
            { value: "COMPLETED", label: t.completed },
          ]}
        />
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#66758a]">{t.deliveryMode}</p>
        <CustomSelect
          ariaLabel={t.deliveryMode}
          value={values.deliveryMode ?? ""}
          placeholder={t.allDeliveryModes}
          onChange={(value) =>
            onChange({
              deliveryMode: (value || undefined) as EventDeliveryMode | undefined,
              checkInMode: undefined,
            })
          }
          options={[
            { value: "", label: t.allDeliveryModes },
            { value: "OFFLINE", label: t.OFFLINE },
            { value: "ONLINE", label: t.ONLINE },
          ]}
        />
      </div>
      {values.deliveryMode === "OFFLINE" ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#66758a]">{t.checkInMode}</p>
          <CustomSelect
            ariaLabel={t.checkInMode}
            value={values.checkInMode ?? ""}
            placeholder={t.allCheckInModes}
            onChange={(value) =>
              onChange({ checkInMode: (value || undefined) as CheckInMode | undefined })
            }
            options={[
              { value: "", label: t.allCheckInModes },
              { value: "ONE_WAY", label: t.oneWay },
              { value: "TWO_WAY", label: t.twoWay },
            ]}
          />
        </div>
      ) : null}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#66758a]">{t.organizer}</p>
        <SearchableCombobox
          selected={values.organizer}
          search={values.organizer?.label ?? state.organizerTerm}
          onSearchChange={(term) => {
            state.setOrganizerTerm(term);
            onChange({ organizer: null });
          }}
          onSelect={(organizer) => {
            state.setOrganizerTerm("");
            onChange({ organizer });
          }}
          options={(state.organizers.data?.data ?? []).map((item) => ({
            value: item.id,
            label: organizerLabel(item),
          }))}
          placeholder={t.allOrganizers}
          ariaLabel={t.organizer}
          clearLabel={t.clearOrganizer}
          loadingLabel={t.loadingOptions}
          emptyMessage={t.noOptions}
          minimumCharactersMessage={t.searchHint}
          errorMessage={state.organizerError ?? undefined}
          retryLabel={t.retry}
          onRetry={() => void state.organizers.refetch()}
          loading={state.organizers.isFetching}
        />
      </div>
    </div>
  );
}
