"use client";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { SearchableCombobox } from "@/components/ui/SearchableCombobox";
import type { useStudentEvents } from "@/hooks/events/useStudentEvents";
import { organizerLabel } from "@/lib/event-form";
import type { CheckInMode, EventDeliveryMode, StudentEventFilters } from "@/types/events";
export function StudentEventFilters({ state }: { state: ReturnType<typeof useStudentEvents> }) {
  const { t } = state;
  return (
    <div className="mt-4 rounded-[22px] border border-[#d9e3ee] bg-white p-4 shadow-[0_18px_45px_-38px_rgba(16,42,80,.6)] sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-bold text-[#263b58]">
          <SlidersHorizontal size={17} /> {t.filters}
        </p>
        <Button type="button" onClick={state.clearFilters} variant="ghost" size="sm">
          {t.clearFilters}
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#66758a]">{t.eventStatus}</p>
          <CustomSelect
            ariaLabel={t.eventStatus}
            value={state.filters.status ?? ""}
            placeholder={t.allStatuses}
            onChange={(value) => {
              state.updateFilters((current) => ({
                ...current,
                status: (value || undefined) as StudentEventFilters["status"],
              }));
            }}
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
            value={state.filters.deliveryMode ?? ""}
            placeholder={t.allDeliveryModes}
            onChange={(value) => {
              state.updateDeliveryMode((value || undefined) as EventDeliveryMode | undefined);
            }}
            options={[
              { value: "", label: t.allDeliveryModes },
              { value: "OFFLINE", label: t.OFFLINE },
              { value: "ONLINE", label: t.ONLINE },
            ]}
          />
        </div>
        {state.filters.deliveryMode === "OFFLINE" ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#66758a]">{t.checkInMode}</p>
            <CustomSelect
              ariaLabel={t.checkInMode}
              value={state.filters.checkInMode ?? ""}
              placeholder={t.allCheckInModes}
              onChange={(value) => {
                state.updateFilters((current) => ({
                  ...current,
                  checkInMode: (value || undefined) as CheckInMode | undefined,
                }));
              }}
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
            selected={state.selectedOrganizerOption}
            search={state.organizerTerm}
            onSearchChange={state.updateOrganizerSearch}
            onSelect={state.selectOrganizer}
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
    </div>
  );
}
