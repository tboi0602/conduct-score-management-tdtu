"use client";

import { useMemo } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { AcademicForm } from "@/components/admin/academic/AcademicForm";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { IconButton } from "@/components/ui/IconButton";
import { SheetTable } from "@/components/ui/SheetTable";
import { SheetToolbar } from "@/components/ui/SheetToolbar";
import { useAcademicManagement } from "@/hooks/academic/useAcademicManagement";
import { useColumns, type ColumnDef } from "@/hooks/ui/useColumns";
import { useDrawerUrl } from "@/hooks/ui/useDrawerUrl";
import type { AcademicKind, AcademicRecord } from "@/types/admin";

export function AcademicManagement({ kind }: { kind: AcademicKind }) {
  const state = useAcademicManagement(kind);
  const { text, canEdit, canDelete, selectDelete } = state;
  const { openForm } = state.form;
  const label = text[kind];
  const columns = useMemo<ColumnDef<AcademicRecord>[]>(() => {
    const definitions: ColumnDef<AcademicRecord>[] = [
      {
        key: "code",
        title: text.code,
        width: 135,
        render: (item) => <span className="font-mono font-semibold">{item.code}</span>,
      },
      {
        key: "name",
        title: text.name,
        minWidth: 220,
        render: (item) => <span className="font-semibold">{item.name}</span>,
      },
    ];
    if (kind !== "faculties") {
      definitions.push({
        key: "parent",
        title: text.parent,
        minWidth: 180,
        render: (item) => item.faculty?.name ?? item.major?.name ?? "—",
      });
    }
    definitions.push({
      key: "dependencies",
      title: text.dependencies,
      width: 155,
      align: "center",
      render: (item) => item._count?.majors ?? item._count?.classes ?? item._count?.students ?? 0,
    });
    if (canEdit || canDelete) {
      definitions.push({
        key: "actions",
        title: text.actions,
        width: 100,
        align: "right",
        sticky: "right",
        render: (item) => (
          <div className="flex justify-end gap-1">
            {canEdit ? (
              <IconButton
                label={text.edit}
                tone="brand"
                className="!h-7 !w-7 !rounded-lg"
                onClick={(event) => {
                  event.stopPropagation();
                  openForm(item);
                }}
              >
                <Pencil size={14} />
              </IconButton>
            ) : null}
            {canDelete ? (
              <IconButton
                label={text.remove}
                tone="danger"
                className="!h-7 !w-7 !rounded-lg"
                onClick={(event) => {
                  event.stopPropagation();
                  selectDelete(item);
                }}
              >
                <Trash2 size={14} />
              </IconButton>
            ) : null}
          </div>
        ),
      });
    }
    return definitions;
  }, [kind, text, canEdit, canDelete, openForm, selectDelete]);
  const { allColumns, visibleColumns, hiddenKeys, toggleColumn } = useColumns(
    columns,
    `sheet.columns.academic.${kind}`,
  );
  const selectedFaculty = state.faculties.find((faculty) => faculty.id === state.facultyId);
  const selectedMajor = state.filterMajors.find((major) => major.id === state.majorId);
  const activeFilters = [
    ...(state.facultyId
      ? [{ key: "faculty", label: selectedFaculty?.name ?? text.selectFaculty }]
      : []),
    ...(state.majorId ? [{ key: "major", label: selectedMajor?.name ?? text.selectMajor }] : []),
  ];

  useDrawerUrl({
    items: state.items,
    isLoading: state.isLoading,
    isOpen: state.form.open,
    editingId: state.form.editing?.id,
    canCreate: state.canCreate,
    canEdit,
    openCreate: () => openForm(null),
    openEdit: openForm,
  });

  return (
    <section
      aria-label={label.title}
      className="absolute inset-0 flex min-h-0 min-w-0 overflow-hidden"
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <SheetTable
          columns={visibleColumns}
          data={state.items}
          rowKey={(item) => item.id}
          isLoading={state.isLoading || state.isFetching}
          error={state.listError}
          onRetry={() => void state.reload()}
          pagination={state.pagination}
          onPageChange={state.setPage}
          onRowClick={canEdit ? openForm : undefined}
          activeRowId={state.form.open ? state.form.editing?.id : null}
          toolbar={
            <>
              <SheetToolbar
                search={state.searchTerm}
                onSearchChange={state.setSearchTerm}
                searchPlaceholder={label.search}
                compactSearch
                columns={allColumns}
                hiddenColumnKeys={hiddenKeys}
                onToggleColumn={toggleColumn}
                activeFilters={activeFilters}
                onClearFilters={state.clearFilters}
                filters={
                  <>
                    {state.showFacultyFilter ? (
                      <CustomSelect
                        value={state.facultyId}
                        onChange={state.changeFacultyFilter}
                        options={state.faculties.map((faculty) => ({
                          value: faculty.id,
                          label: `${faculty.code} — ${faculty.name}`,
                        }))}
                        placeholder={text.allFaculties}
                        searchable
                        className="w-48 shrink-0"
                      />
                    ) : null}
                    {kind === "classes" ? (
                      <CustomSelect
                        value={state.majorId}
                        onChange={state.setMajorId}
                        options={state.filterMajors.map((major) => ({
                          value: major.id,
                          label: `${major.code} — ${major.name}`,
                        }))}
                        placeholder={text.allMajors}
                        disabled={state.classScoped && !state.scopedFaculty}
                        searchable
                        className="w-48 shrink-0"
                      />
                    ) : null}
                  </>
                }
                actions={
                  state.canCreate ? (
                    <Button size="sm" onClick={() => openForm(null)}>
                      <Plus size={14} />
                      {label.add}
                    </Button>
                  ) : undefined
                }
              />
              {state.searchHint ? (
                <p className="bg-[#f7f9fc] px-3 pb-2 text-xs text-[#52647d]">{state.searchHint}</p>
              ) : null}
            </>
          }
        />
      </div>
      <AcademicForm kind={kind} state={state} />
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onClose={() => state.selectDelete(null)}
        onConfirm={() => void state.confirmDelete()}
        title={label.delete}
        subject={state.deleting?.name}
        description={text.deleteHint}
        pending={state.deletingPending}
        error={state.deleteError}
      />
    </section>
  );
}
