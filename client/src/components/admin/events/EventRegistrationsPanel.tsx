"use client";

import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { SearchableCombobox } from "@/components/ui/SearchableCombobox";
import { OpsDetailDrawer } from "@/components/ui/OpsDetailDrawer";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useEventRegistrations } from "@/hooks/events/useEventRegistrations";
import { useRegistrationColumns } from "@/hooks/events/useRegistrationColumns";
import { useAdminTranslations } from "@/hooks/layout/useAdminTranslations";
import type { ManagedEvent } from "@/types/events";

const STATUSES = ["REGISTERED", "CANCELLED", "ATTENDED", "ABSENT"] as const;

export function EventRegistrationsPanel({
  event,
  onClose,
}: {
  event: ManagedEvent | null;
  onClose: () => void;
}) {
  if (!event) return null;
  return <PanelContent event={event} onClose={onClose} />;
}

function PanelContent({ event, onClose }: { event: ManagedEvent; onClose: () => void }) {
  const { t } = useAdminTranslations();
  const state = useEventRegistrations(event.id);
  const columns = useRegistrationColumns({
    onCancel: state.setCancelTarget,
    disabled: state.isMutating,
  });
  const quota = `${event.registeredCount}${
    event.capacity === null ? ` · ${t.unlimited}` : `/${event.capacity}`
  }`;
  const eventEnded = new Date(event.timeEnd).getTime() < Date.now();
  const overCapacity = event.capacity !== null && event.registeredCount > event.capacity;
  const error = state.registrations.error
    ? extractServerErrorMessage(state.registrations.error, t.loadError)
    : null;

  return (
    <>
      <OpsDetailDrawer
        open
        onClose={onClose}
        title={t.registrations}
        subtitle={`${event.name} · ${quota}`}
        storageKey="ops.drawer.registrations.width"
        defaultWidth={720}
        minWidth={480}
        flush
      >
        {overCapacity ? (
          <p className="m-3 rounded-xl bg-[#fff7e8] p-3 text-sm font-semibold text-[#9a6412]">
            {t.overCapacity}
          </p>
        ) : null}
        <div className="min-h-0 flex-1">
          <SheetTable
            columns={columns}
            data={state.registrations.data?.data ?? []}
            rowKey={(item) => item.id}
            isLoading={state.registrations.isPending}
            error={error}
            onRetry={() => void state.registrations.refetch()}
            pagination={state.pagination}
            onPageChange={state.setPage}
            toolbar={
              <SheetToolbar
                search={state.term}
                onSearchChange={state.updateTerm}
                searchPlaceholder={t.registrationSearch}
                filters={
                  <div className="w-44 shrink-0">
                    <CustomSelect
                      value={state.status}
                      onChange={state.updateStatus}
                      ariaLabel={t.registrationStatus}
                      placeholder={t.allRegistrationStatuses}
                      options={[...STATUSES.map((value) => ({ value, label: t[value] }))]}
                    />
                  </div>
                }
                actions={
                  eventEnded ? null : (
                    <div className="w-72">
                      <SearchableCombobox
                        selected={null}
                        search={state.studentTerm}
                        onSearchChange={state.setStudentTerm}
                        onSelect={(option) => {
                          if (option) void state.add(option.value);
                        }}
                        options={(state.students.data?.data ?? []).map((student) => ({
                          value: student.id,
                          label: `${student.studentCode} · ${student.user.name}`,
                        }))}
                        placeholder={t.selectStudent}
                        ariaLabel={t.selectStudent}
                        clearLabel={t.clearFilter}
                        retryLabel={t.retry}
                        loadingLabel={t.loading}
                        emptyMessage={t.noOptions}
                        minimumCharactersMessage={t.registrationSearch}
                        loading={state.students.isFetching || state.isMutating}
                        disabled={state.isMutating}
                      />
                    </div>
                  )
                }
              />
            }
          />
        </div>
      </OpsDetailDrawer>
      <ConfirmDialog
        open={Boolean(state.cancelTarget)}
        onClose={() => state.setCancelTarget(null)}
        onConfirm={() => state.cancelTarget && void state.cancel(state.cancelTarget.student.id)}
        title={t.cancel}
        subject={state.cancelTarget?.student.user.name ?? ""}
        pending={state.isMutating}
      />
    </>
  );
}
