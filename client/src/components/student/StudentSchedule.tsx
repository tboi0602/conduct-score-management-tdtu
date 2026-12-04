"use client";

import { CalendarDays, ChevronLeft, ChevronRight, Save } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { extractServerErrorMessage } from "@/hooks/api/useApi";
import { useAdminAccess } from "@/hooks/auth/useAdminAccess";
import type { ClassSession } from "@/types/schedule";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { PageLoadingSkeleton } from "@/components/ui/PageLoadingSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useStudentSchedule } from "@/hooks/schedules/useStudentSchedule";
import { scheduleMessages } from "@/i18n/schedule-messages";

const time = (value: string) => value.slice(11, 16);

export function StudentSchedule() {
  const { locale } = useLanguage();
  const t = scheduleMessages[locale];
  const state = useStudentSchedule();
  const access = useAdminAccess();
  const canEdit = access.can("schedule.update-own");
  const saving = state.isSavingDefault || state.isSavingWeek;
  const loadError = state.semesters.error ?? state.schedule.error;
  const [editorMode, setEditorMode] = useState<"default" | "week">("default");
  const data = state.schedule.data;
  const semester = data?.semester;
  if (state.semesters.isPending || (state.semesterId && state.schedule.isPending))
    return <PageLoadingSkeleton />;

  return (
    <section className="mx-auto max-w-7xl">
      <header className="flex flex-col gap-4 border-b border-[#e2e8f0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#154a9b]">
            <CalendarDays size={17} /> {t.brand}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-[#102a50]">{t.title}</h1>
          <p className="mt-2 text-sm text-[#60728a]">{t.subtitle}</p>
        </div>
        <CustomSelect
          className="w-full sm:w-60"
          value={state.semesterId}
          onChange={state.changeSemester}
          placeholder={t.semester}
          ariaLabel={t.semester}
          disabled={saving}
          options={(state.semesters.data?.data ?? []).map((item) => ({
            value: item.id,
            label: `${item.type} · ${item.year}`,
          }))}
        />
      </header>

      {loadError ? (
        <div role="alert" className="mt-6 space-y-3 rounded-xl bg-red-50 p-4 text-red-700">
          <p>{extractServerErrorMessage(loadError, t.loadError)}</p>
          <Button
            variant="secondary"
            onClick={() =>
              void (state.semesters.error ? state.semesters.refetch() : state.schedule.refetch())
            }
          >
            {t.retry}
          </Button>
        </div>
      ) : !state.semesters.data?.data.length ? (
        <p role="status" className="mt-6 rounded-xl border bg-white p-4 text-sm text-[#66758a]">
          {t.noSemesters}
        </p>
      ) : null}
      {data ? (
        <ScheduleCard title={t.editorTitle} hint={t.editorHint}>
          <div className="mb-5 grid max-w-xl grid-cols-2 gap-2 rounded-xl bg-[#eef3f8] p-1.5">
            {(["default", "week"] as const).map((mode) => {
              const active = editorMode === mode;
              return (
                <Button
                  key={mode}
                  variant={active ? "primary" : "ghost"}
                  aria-pressed={active}
                  disabled={saving}
                  onClick={() => setEditorMode(mode)}
                  className="h-auto min-h-10 whitespace-normal py-2"
                >
                  {mode === "default" ? t.defaultTitle : t.exceptionsTitle}
                </Button>
              );
            })}
          </div>

          <p className="mb-4 text-sm text-[#66758a]">
            {editorMode === "default" ? t.defaultHint : t.exceptionsHint}
          </p>

          {editorMode === "week" ? (
            <div className="mb-4 flex items-center justify-between gap-3">
              <IconButton
                label={t.previousWeek}
                disabled={saving}
                onClick={() => state.changeWeek(-1)}
              >
                <ChevronLeft size={18} />
              </IconButton>
              <strong className="min-w-0 text-center text-sm text-[#263b58]">
                {state.weekStart} – {state.days[6]}
              </strong>
              <IconButton label={t.nextWeek} disabled={saving} onClick={() => state.changeWeek(1)}>
                <ChevronRight size={18} />
              </IconButton>
            </div>
          ) : null}

          {editorMode === "week" && state.week.isPending ? <PageLoadingSkeleton /> : null}
          {editorMode === "week" && state.week.error ? (
            <div
              role="alert"
              className="mb-4 space-y-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              <p>{extractServerErrorMessage(state.week.error, t.loadError)}</p>
              <Button variant="secondary" onClick={() => void state.week.refetch()}>
                {t.retry}
              </Button>
            </div>
          ) : null}
          {editorMode === "default" ? (
            <ScheduleGrid
              sessions={data.sessions}
              days={t.days.map((label, index) => ({ label, dayOfWeek: index + 2 }))}
              cell={(day, session) => {
                const active = state.selected.has(`${day.dayOfWeek}:${session.id}`);
                return (
                  <Button
                    size="sm"
                    variant={active ? "primary" : "secondary"}
                    aria-pressed={active}
                    aria-label={`${day.label}, ${session.name}: ${active ? t.hasClass : t.empty}`}
                    disabled={!canEdit || saving}
                    onClick={() => state.toggleDefault(day.dayOfWeek, session.id)}
                    className="h-auto min-h-14 w-full whitespace-normal py-2"
                  >
                    {active ? t.hasClass : t.empty}
                  </Button>
                );
              }}
            />
          ) : state.week.data ? (
            <ScheduleGrid
              sessions={state.week.data.sessions}
              days={state.days.map((date, index) => ({
                label: `${t.days[index]} ${date.slice(8, 10)}/${date.slice(5, 7)}`,
                dayOfWeek: index + 2,
                date,
              }))}
              cell={(day, session) => {
                const key = `${day.date}:${session.id}`;
                const exception = state.exceptions.get(key);
                const hasDefault = state.selected.has(`${day.dayOfWeek}:${session.id}`);
                const disabled =
                  !canEdit ||
                  saving ||
                  state.defaultDirty ||
                  !day.date ||
                  day.date < (state.week.data?.today ?? "") ||
                  day.date < semester!.startDate.slice(0, 10) ||
                  day.date > semester!.endDate.slice(0, 10);
                const label =
                  exception?.status === "HAS_CLASS"
                    ? t.makeup
                    : exception?.status === "NO_CLASS"
                      ? t.off
                      : hasDefault
                        ? t.hasClass
                        : t.empty;
                const variant =
                  exception?.status === "HAS_CLASS"
                    ? "warning"
                    : exception?.status === "NO_CLASS"
                      ? "success"
                      : hasDefault
                        ? "primary"
                        : "secondary";
                return (
                  <Button
                    size="sm"
                    variant={variant}
                    aria-pressed={Boolean(exception)}
                    aria-label={`${day.label}, ${session.name}: ${label}`}
                    disabled={disabled}
                    onClick={() => state.toggleException(day.date!, day.dayOfWeek, session.id)}
                    className="h-auto min-h-14 w-full whitespace-normal py-2"
                  >
                    {label}
                  </Button>
                );
              }}
            />
          ) : null}

          {editorMode === "default" ? (
            <ActionButton
              label={state.isSavingDefault ? t.saving : t.saveDefault}
              disabled={!canEdit || !state.defaultDirty || saving}
              loading={state.isSavingDefault}
              onClick={() => void state.saveDefault()}
            />
          ) : (
            <>
              {state.defaultDirty ? (
                <p className="mt-3 text-sm text-amber-700">{t.updateDefaultFirst}</p>
              ) : null}
              <ActionButton
                label={state.isSavingWeek ? t.saving : t.saveWeek}
                disabled={!canEdit || !state.weekDirty || state.defaultDirty || saving}
                loading={state.isSavingWeek}
                onClick={() => void state.saveWeek()}
              />
              {state.saveWeekError ? (
                <p role="alert" className="mt-3 text-sm text-red-700">
                  {state.saveWeekError}
                </p>
              ) : null}
            </>
          )}
          {editorMode === "default" && state.saveDefaultError ? (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {state.saveDefaultError}
            </p>
          ) : null}
        </ScheduleCard>
      ) : null}
      <ConfirmDialog
        open={Boolean(state.pendingNavigation)}
        onClose={state.cancelNavigation}
        onConfirm={state.confirmNavigation}
        title={t.discardTitle}
        description={t.discardDescription}
        confirmLabel={t.discard}
        cancelLabel={t.cancel}
      />
    </section>
  );
}

function ScheduleCard({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mt-6 rounded-2xl border border-[#d9e3ee] bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold text-[#102a50]">{title}</h2>
      <p className="mt-1 text-sm text-[#66758a]">{hint}</p>
      <div className="mt-5">{children}</div>
    </article>
  );
}

function ScheduleGrid({
  sessions,
  days,
  cell,
}: {
  sessions: ClassSession[];
  days: Array<{ label: string; dayOfWeek: number; date?: string }>;
  cell: (
    day: { label: string; dayOfWeek: number; date?: string },
    session: ClassSession,
  ) => React.ReactNode;
}) {
  const { locale } = useLanguage();
  const t = scheduleMessages[locale];
  return (
    <div className="overflow-x-auto">
      {/* design-ignore-next-line raw-table -- Weekly timetable grid with day/session headers, not a record list. */}
      <table className="w-full min-w-[900px] border-separate border-spacing-2">
        <thead>
          <tr>
            <th scope="col" className="w-32 text-left text-xs text-[#66758a]">
              {t.sessionCount.replace("{count}", String(sessions.length))}
            </th>
            {days.map((day) => (
              <th
                key={day.label}
                scope="col"
                className="text-center text-xs font-bold text-[#40546f]"
              >
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr key={session.id}>
              <th scope="row" className="text-left">
                <span className="block text-sm font-bold text-[#102a50]">{session.name}</span>
                <span className="text-xs font-normal text-[#718096]">
                  {time(session.startTime)}–{time(session.endTime)}
                </span>
              </th>
              {days.map((day) => (
                <td key={day.label}>{cell(day, session)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActionButton({
  label,
  disabled,
  loading,
  onClick,
}: {
  label: string;
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      disabled={disabled}
      loading={loading}
      onClick={onClick}
      className="mt-5 h-auto min-h-11 w-full whitespace-normal py-2.5 sm:w-auto"
    >
      {!loading ? <Save size={17} /> : null}
      {label}
    </Button>
  );
}
