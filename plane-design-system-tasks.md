# Áp dụng design system cho toàn bộ client — hướng dẫn + task theo trang

Nguồn quy tắc: `AGENTS.md`, `client/AGENTS.md` (mục *Shared building blocks*, *RBAC in the client*,
*Text and error rules*, *Query and cache rules*), skill `.claude/skills/project-rules-review`.
Trang mẫu đã đạt chuẩn: **Vai trò** (`RolesManagement.tsx` + `useRolesManagement.ts`), **Quyền**,
**Người dùng / Sinh viên / Nhân sự**. Số lỗi lấy từ `node scripts/check-design-rules.mjs` trên nhánh
`feat/rbac-user-management-ui-fixes` (96ee9da).

Tài liệu gồm 2 phần:
- **Phần 1 — Cách áp dụng (P1–P9):** mỗi mẫu có quy tắc, code mẫu lấy từ code thật, và lỗi hay gặp.
- **Phần 2 — Task theo trang:** mỗi task là một trang, ghi rõ áp dụng mẫu nào, tạo hook/key gì, file nào.

---

# Phần 1 — Cách áp dụng

## P1. Cấu trúc một trang (tách 3 lớp)

```
app/(admin)/admin/<route>/page.tsx      → chỉ bọc quyền + render component
components/admin/<feature>/<Feature>Management.tsx   → chỉ render UI
hooks/<feature>/use<Feature>Management.ts            → toàn bộ query, mutation, state của form
services/<feature>.ts                                → chỉ gọi HTTP (authHttp)
```

`page.tsx` chỉ làm một việc:

```tsx
export default function AppealsPage() {
  return (
    <AdminResourceAccess permission="appeal.read">
      <AdminAppeals />
    </AdminResourceAccess>
  );
}
```

Quy tắc:
- Component **không** import `@tanstack/react-query`, **không** gọi `xxxService` trực tiếp.
  Hiện vi phạm: `ReportsManagement.tsx`, `EventForm.tsx`, `EventOrganizerFilter.tsx` (có `useQuery`),
  `app/(dashboard)/events/[slug]/page.tsx` (có `useQuery`/`useMutation`), `StudentQrScanner.tsx`
  (gọi `attendanceService` trực tiếp).
- Hook trả về một object phẳng mà component chỉ việc đọc: `items`, `pagination`, `setPage`, `isLoading`,
  `error`, `editing`, `openCreate`, `openEdit`, `closeModal`, `submit`, `deleting`, `setDeleting`,
  `confirmDelete`, `isSaving`, `actionError` (xem `useRolesManagement` return).

## P2. Gọi API ghi dữ liệu bằng `useApi`

`useApi()` trả `{ execute, isLoading, error, clearError }`. `execute(fn, options)`:
- chạy `fn`, nếu thành công: toast `successMessage` (nếu có) rồi gọi `onSuccess(result)`;
- nếu lỗi: lấy message bằng `extractServerErrorMessage` (4xx → message server, mạng → message lỗi,
  5xx → câu dự phòng), lưu vào `error`, toast lỗi (trừ khi `silentError: true`), gọi `onError(message, raw)`;
- luôn trả `result` hoặc `null`, **không throw** → không cần `try/catch` trong hook.

Mẫu chuẩn (khuôn rút từ `useRolesManagement.ts`; tên `appealService.review`, `t.appealApproved`,
`queryKeys.appeals` là minh họa — tạo đúng tên khi làm task):

```ts
export function useAppealsManagement() {
  const { t } = useAdminTranslations();
  const queryClient = useQueryClient();
  const { execute, isLoading: isSaving, error: actionError, clearError } = useApi();
  const [reviewing, setReviewing] = useState<Appeal | null>(null);

  const review = useCallback(
    async (decision: "APPROVED" | "REJECTED", note: string) => {
      if (!reviewing) return;
      await execute(() => appealService.review(reviewing.id, { decision, note }), {
        successMessage: decision === "APPROVED" ? t.appealApproved : t.appealRejected,
        onSuccess: (response) => {
          updateCachedEntity(queryClient, queryKeys.appeals.all, response.data);
          void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
          setReviewing(null);
        },
      });
    },
    [execute, queryClient, reviewing, t],
  );

  return { reviewing, setReviewing, review, isSaving, actionError, clearError };
}
```

Component hiển thị lỗi **ở gần form** (rule "Errors appear near their field or form"):

```tsx
{state.actionError ? (
  <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-xs text-[#b72e3f]">
    {state.actionError}
  </p>
) : null}
```

Khi nào dùng gì:

| Trường hợp | Dùng | Ghi chú |
|---|---|---|
| Tạo/sửa/xóa một bản ghi, hành động một nút | `useApi().execute` | Như mẫu trên |
| CRUD theo đúng khuôn create/update/delete + modal | `useCrudManagement` | T0 sẽ đổi bên trong sang `useApi` |
| Hành động nhiều bản ghi trả `BulkActionResponse` | `useBulkAction` | Toast số thành công/thất bại |
| Lỗi có `code` cần gắn vào field | `onError: (msg, raw) => …` | Xem dưới |
| Đọc dữ liệu (danh sách, chi tiết) | `usePaginatedData` / `useQuery` | **Không** dùng `useApi` để đọc |

Ánh xạ mã lỗi sang field (đã dùng ở `useUsersManagement`):

```ts
onError: (message, raw) => {
  if (raw instanceof HttpError && raw.code === "STAFF_EMAIL_INVALID") {
    setFieldErrors({ email: t.staffEmailInvalid });
    return;
  }
  // mã không biết: giữ message server (useApi đã toast và set actionError)
},
```

Lỗi hay gặp cần sửa khi chuyển sang `useApi`:
- `catch { showToast(t.xxxError, "error") }` → mất message server. Thay bằng `execute`.
- Vừa `useApi` vừa tự `showToast` lỗi → toast hai lần. Chỉ dùng một.
- Bọc `execute` trong `try/catch` → thừa, `execute` không throw.
- Kiểm tra trước ở client (ví dụ "không thể tự xóa chính mình") vẫn được toast chuỗi i18n của client —
  đó không phải lỗi server.

> Bổ sung ở T0: `UseApiOptions` thêm `fallbackMessage?: string` để lỗi 5xx của từng hành động có câu
> riêng (`t.roleSaveError`) thay vì luôn là `t.loadError`.

## P3. Đọc danh sách: `usePaginatedData` + `useUrlQueryState` + `useDebounce(…, 500)`

```ts
// hook
export function useAppealsList() {
  const [search, setSearch] = useUrlQueryState("search");
  const [status, setStatus] = useUrlQueryState("status");
  const debounced = useDebounce(search, 500);
  const effectiveSearch = debounced.trim().length > 2 ? debounced.trim() : "";
  const filters = useMemo(() => ({ search: effectiveSearch, status }), [effectiveSearch, status]);
  const list = usePaginatedData(queryKeys.appeals.list(filters), (page, limit) =>
    appealService.list({ ...filters, page, limit }),
  );
  return { ...list, search, setSearch, status, setStatus };
}
```

- `usePaginatedData` tự lưu `?page=` trên URL và **tự về trang 1 khi query key đổi** — không viết lại
  `useEffect(setPage(1))`.
- Mọi bộ lọc người dùng chọn phải ở URL (`useUrlQueryState`) để F5/chia sẻ link giữ nguyên.
- Lỗi đọc: `list.error` đưa thẳng vào `SheetTable error={…}`. Nếu muốn message server cho lỗi đọc, dùng
  `extractServerErrorMessage(list.requestError, t.loadError)`.
- Dữ liệu tham chiếu (danh sách khoa, role…) dùng `useQuery` với `staleTime` dài (10–60 phút).

## P4. Query key chỉ lấy từ `src/lib/query-keys.ts`

Thêm key mới vào file này, theo khuôn có sẵn:

```ts
appeals: {
  all: ["admin", "appeals"] as const,
  list: (filters: AppealFilters) => ["admin", "appeals", "list", filters] as const,
},
dashboard: {
  all: ["admin", "dashboard"] as const,
},
```

- Cấm `queryKey: ["admin", ...]` trong hook/component (script báo `inline-query-key`).
- Sau khi ghi: ưu tiên cập nhật cache bằng `updateCachedEntity` / `prependCachedEntity` /
  `removeCachedEntity` (`lib/admin-query-cache.ts`), chỉ `invalidateQueries` khi không chắc đúng
  (ví dụ thay đổi làm bản ghi rơi khỏi bộ lọc).

## P5. Bảng: `SheetTable` + `SheetToolbar` + `useColumns`

```tsx
const columnDefs = useMemo<ColumnDef<Appeal>[]>(() => [
  { key: "ordinal", title: t.ordinal, width: 64, align: "center", sticky: "left",
    render: (_row, i) => (state.page - 1) * state.pagination.limit + i + 1 },
  { key: "student", title: t.student, width: 220, render: (row) => row.student.name },
  { key: "status", title: t.status, width: 140, align: "center",
    render: (row) => <StatusBadge status={row.status} /> },
  ...(can("appeal.manage") ? [{ key: "actions", title: t.actions, width: 96, sticky: "right" as const,
    render: (row: Appeal) => (
      <IconButton label={t.review} tone="brand" onClick={(e) => { e.stopPropagation(); state.setReviewing(row); }}>
        <Eye size={13} />
      </IconButton>
    ) }] : []),
], [can, state, t]);
const { visibleColumns, allColumns, hiddenKeys, toggleColumn } = useColumns(columnDefs, "sheet.columns.appeals");

return (
  <section className="flex h-dvh w-full overflow-hidden">
    <div className="min-w-0 flex-1 overflow-hidden">
      <SheetTable
        columns={visibleColumns} data={state.items} rowKey={(r) => r.id}
        isLoading={state.isLoading} error={state.error}
        pagination={state.pagination} onPageChange={state.setPage}
        onRowClick={(r) => state.setReviewing(r)}
        toolbar={
          <SheetToolbar
            search={state.search} onSearchChange={state.setSearch} searchPlaceholder={t.appealSearch}
            filters={<div className="w-44"><CustomSelect value={state.status} onChange={state.setStatus}
              options={statusOptions} placeholder={t.allStatuses} /></div>}
            activeFilters={activeFilters} onClearFilters={state.clearFilters}
            columns={allColumns} hiddenColumnKeys={hiddenKeys} onToggleColumn={toggleColumn}
          />
        }
      />
    </div>
    {/* drawer, confirm dialog */}
  </section>
);
```

- Không còn `AdminPageHeader`, `ManagementTable`, `PaginationControls`, `TableState`, `<table>` viết tay.
- Tiêu đề cột, placeholder, nhãn trạng thái đều là key i18n.
- Nút trong cột hành động luôn là `IconButton` (đã có tooltip + `aria-label`), gọi `e.stopPropagation()`.
- `storageKey` của `useColumns` dạng `sheet.columns.<trang>` để nhớ cột ẩn theo trang.
- Ngoại lệ hợp lệ: lưới lịch tuần (`StudentSchedule`) — giữ `<table>` và ghi chú
  `{/* Lịch tuần, không phải danh sách: không dùng SheetTable */}` (script hiện chưa có rule cho
  `<table>`, nên mục này kiểm tra tay khi review).

## P6. Form, chi tiết, xác nhận

| Nhu cầu | Component |
|---|---|
| Xem chi tiết / tạo / sửa có nhiều field | `OpsDetailDrawer` (+ `storageKey="ops.drawer.width.<trang>"`) |
| Form ngắn 1–3 field, hộp nhập link | `Modal` |
| Xóa / khóa / hành động không hoàn tác | `ConfirmDialog` (`title`, `subject`, `description`, `confirmLabel`, `pending`) |

```tsx
<OpsDetailDrawer open={state.isModalOpen} onClose={state.closeModal}
  title={state.editing ? t.editCriteria : t.addCriteria} storageKey="ops.drawer.width.criteria"
  footer={<>
    <Button variant="secondary" onClick={state.closeModal}>{t.cancel}</Button>
    <Button type="submit" form="criteria-form" loading={state.isSaving}>{t.save}</Button>
  </>}>
  <form id="criteria-form" key={state.editing?.id ?? "new"} onSubmit={state.submit} className="space-y-4">
    <Input label={t.criteriaName} name="name" required defaultValue={state.editing?.name ?? ""}
      error={state.fieldErrors.name} />
    <CustomSelect name="semesterId" value={semesterId} onChange={setSemesterId}
      options={semesterOptions} placeholder={t.selectSemester} />
    {state.actionError ? <p role="alert" className="…">{state.actionError}</p> : null}
  </form>
</OpsDetailDrawer>
```

- `key={editing?.id ?? "new"}` trên `<form>` để reset field khi đổi bản ghi.
- `CustomSelect` có `name` → tự render `<input type="hidden">`, đọc được bằng `FormData`.
- Field có lỗi riêng dùng `Input error={…}`; label nằm trên field (đã có trong `Input`).
- Cấm `window.alert/confirm/prompt`.

## P7. Nút và field

| Thay | Bằng |
|---|---|
| `<button>` có chữ | `<Button variant="primary|secondary|ghost|danger" size="sm|md" loading>` |
| `<button>` chỉ có icon | `<IconButton label={t.x} tone="brand|neutral|danger">` |
| `<input type="text|email|password|number|date|search">` | `<Input label error prefixIcon>` |
| `<textarea>` | Field textarea dùng chung (tạo ở T0, cùng style `Input`) |
| `<select>` | `<CustomSelect>`; danh sách dài/tìm kiếm → `<SearchableCombobox>` |
| `title="…"` trên thẻ HTML | `<Tooltip label={t.x}>` |

Checkbox, radio, file, hidden được giữ thẻ gốc. Thiếu biến thể (ví dụ nút sidebar nền tối) → thêm vào
`components/ui/*`, không viết lại trong trang.

## P8. Chuỗi giao diện qua i18n

Dự án đã chia file theo miền trong `src/i18n/`: `admin-messages`, `dashboard-messages`,
`attendance-messages`, `event-messages`, `student-event-messages`, `conduct-score-messages`,
`schedule-messages`, `student-notification-messages`, `report-messages`, `management-messages`.

Cách làm cho một trang:
1. Chọn file theo miền; chưa có thì tạo `src/i18n/<mien>-messages.ts` cùng khuôn và export trong
   `src/i18n/index.ts`:
   ```ts
   export const appealMessages = {
     vi: { title: "Khiếu nại điểm danh", statusPending: "Chờ xử lý", /* … */ },
     en: { title: "Attendance appeals", statusPending: "Pending", /* … */ },
   } as const;
   ```
   Thêm `satisfies Record<keyof typeof appealMessages.vi, string>` cho `en` (như `admin-messages`)
   để thiếu key là lỗi TypeScript.
2. Trong component: `const { locale } = useLanguage(); const t = appealMessages[locale];`
   (hoặc `useAdminTranslations()` nếu key nằm trong `admin-messages`).
3. Thay **mọi** `vi ? "…" : "…"` và `locale === "vi" ? "…" : "…"` bằng `t.key`.
   Giữ được: `locale === "vi" ? "vi-VN" : "en-US"` để định dạng ngày/số.
4. Enum từ server (trạng thái, loại) → map trong i18n:
   `statusLabel: { PENDING: "Chờ xử lý", APPROVED: "Đã chấp nhận", REJECTED: "Đã từ chối" }`.
5. Component nhận nhãn qua props (ví dụ `AttendanceCameraScanner`) **không** có giá trị mặc định tiếng
   Việt; nơi gọi truyền `t.x`.

## P9. Phân quyền trên giao diện

```ts
const { can } = useAdminAccess();
const canManage = can("appeal.manage");
```
- Chỉ dùng `can("resource.action")` để ẩn/hiện nút, cột hành động, nút tạo.
- Không so `role.code`, `session.user.role`. Bản ghi không được sửa/xóa → server trả cờ
  (`isSystem`, `isProtected`), client đọc cờ.
- Permission ở client phải trùng permission của route server tương ứng.

## Chuẩn "Done" cho mọi task trang
1. `node scripts/check-design-rules.mjs <các file của task>` → 0 lỗi (ngoại lệ ghi `design-ignore` có lý do).
2. Không còn `useQuery`/`useMutation`/`xxxService` trong component (P1).
3. Mọi hành động ghi dùng `useApi`/`useCrudManagement`/`useBulkAction`; thử một lỗi 4xx thấy đúng
   message server (P2).
4. Query key mới nằm trong `query-keys.ts` (P4).
5. Bộ lọc, tìm kiếm, trang lưu trên URL; F5 giữ nguyên (P3).
6. Đổi ngôn ngữ vi/en: không còn chuỗi nào đứng yên (P8).
7. Đăng nhập tài khoản thiếu quyền: nút tương ứng ẩn (P9).
8. `npx tsc --noEmit`, `npm run format:check`, `npm run build` pass; kiểm tra < 768px.
9. PR có ảnh trước/sau.

---

# Phần 2 — Task theo trang

Ước lượng: S ≤ 0,5 ngày · M ≈ 1 ngày · L ≈ 2–3 ngày. "Áp dụng" = mẫu ở Phần 1.

## T0 · Nền tảng dùng chung (làm trước)
- Ưu tiên Cao · M
- File: `hooks/api/useApi.ts`, `hooks/shared/useCrudManagement.ts`, `hooks/shared/useBulkAction.ts`,
  `components/ui/SheetTable.tsx`, `components/ui/Input.tsx`, `components/admin/ManagementFeedback.tsx`,
  `components/admin/BulkActionBar.tsx`
- Việc:
  1. `useApi`: thêm `fallbackMessage`.
  2. `useCrudManagement`: bỏ `try/catch` + toast chung, gọi `useApi().execute` (P2); giữ API trả về cũ để
     các trang đang dùng không vỡ.
  3. `useBulkAction`: `onError` dùng `extractServerErrorMessage`.
  4. `SheetTable`: thêm cột checkbox chọn nhiều (thay `SelectionCheckbox`, dùng với `usePageSelection`).
  5. Thêm field textarea dùng chung (`components/ui/Textarea.tsx`, cùng props `label`/`error`).
  6. `ManagementFeedback`, `BulkActionBar` → `Button`.
  7. Thêm `queryKeys.dashboard`, `queryKeys.appeals`, `queryKeys.reports`,
     `queryKeys.conductScores` (P4).
  8. Cập nhật `client/AGENTS.md`: bảng "Khi nào dùng gì" của P2.

---

## Nhóm A — Quản trị

### A1 · Tổng quan — `/admin/dashboard` · Cao · M
- File: `components/admin/dashboard/EnhancedDashboard.tsx`, `StatisticsDashboard.tsx`,
  `components/conduct-scores/ConductScoreReport.tsx`, `hooks/dashboard/useDashboardData.ts`
- Đang dùng: `useDashboardData`, `useAdminAccess`; `CustomSelect`, `Modal`, `PageLoadingSkeleton`.
- Lỗi: 57 (27 chuỗi, 29 ternary, 1 nút); `<table>` trong `StatisticsDashboard` và `ConductScoreReport`.
- Áp dụng: P8, P5 (bảng chỉ đọc), P7.
- Việc:
  1. Chuyển 27 chuỗi + 29 ternary vào `dashboard-messages.ts` (đã có file).
  2. Bảng thống kê khoa → `SheetTable` không `toolbar`, không `pagination`.
  3. Nút → `Button`.

### A2 · Khiếu nại điểm danh — `/admin/appeals` · Cao · M
- File: `components/admin/appeals/AdminAppeals.tsx`, `hooks/appeals/useAdminAppeals.ts`
- Đang dùng: `useAdminAppeals`, `useDebounce`, `useAdminAccess`; `CustomSelect`, `Modal`.
- Lỗi: 53 (22 chuỗi, 23 ternary, 4 nút, 2 input); `<table>` viết tay; query key viết cứng
  `["admin","dashboard"]`; bộ lọc không lưu trên URL.
- Áp dụng: P8 (tạo `appeal-messages.ts`, dùng chung với S1), P3, P4, P5, P6, P2, P9.
- Việc:
  1. Tạo `appeal-messages.ts` (tiêu đề, cột, trạng thái map, placeholder, nhãn chi tiết, toast).
  2. Tách hook: `useAdminAppealsList` (P3: `search`, `status` trên URL) và `useAppealReview` (P2: duyệt/từ
     chối bằng `execute`, `onSuccess` cập nhật cache + invalidate `queryKeys.dashboard.all`).
  3. Danh sách → `SheetTable` + `SheetToolbar` + `useColumns("sheet.columns.appeals")`.
  4. Chi tiết: `Modal` → `OpsDetailDrawer`; ghi chú → `Textarea` (T0); nút Chấp nhận/Từ chối → `Button`;
     ẩn theo `can("appeal.manage")`.

### A3 · Sự kiện — `/admin/events` · Cao · L · phụ thuộc T0, A4
- File: `components/admin/events/EventsManagement.tsx`, `EventFilters.tsx`, `EventForm.tsx`,
  `EventDetails.tsx`, `EventReferenceSelect.tsx`, `EventOrganizerSelect.tsx`, `EventOrganizerFilter.tsx`,
  `hooks/events/useEventManagement.ts`, `hooks/events/useEventOptions.ts`
- Đang dùng: `useEventManagement`, `useEventOptions`, `useCrudManagement`, `useBulkAction`,
  `usePageSelection`, `usePaginatedData`, `useApi`; `CustomSelect`, `SearchableCombobox`, `Modal`,
  `ConfirmDialog`, `IconButton`, `EventCardGallery`; legacy `AdminPageHeader`, `PaginationControls`.
- Lỗi: ~30 ngoài editor (`EventForm` 11 input + `window.alert`); `useQuery` trong `EventForm`,
  `EventOrganizerFilter`.
- Áp dụng: P1, P3, P5, P6, P7, P8.
- Việc:
  1. Chuyển `useQuery` trong `EventForm`/`EventOrganizerFilter` vào `useEventOptions`.
  2. `EventFilters` → `filters` của `SheetToolbar`; giá trị trên URL qua `useUrlQueryState`.
  3. Danh sách → `SheetTable` (hoặc giữ `EventCardGallery` nhưng toolbar + phân trang của `SheetTable`).
  4. `EventForm` → `OpsDetailDrawer`; 11 input → `Input`/`Textarea`/`CustomSelect`;
     `window.alert` (ảnh > 10MB) → lỗi dưới field, chuỗi i18n trong `event-messages.ts`.

### A4 · Trình soạn thảo nội dung sự kiện · TB · M
- File: `components/admin/events/RichTextEditor.tsx`
- Lỗi: 22 (15 nút, `<select>`, `window.prompt` ×2, `window.alert` ×2, 2 chuỗi).
- Áp dụng: P7, P6, P8.
- Việc: nút toolbar → `IconButton label={t.bold}…`; chọn heading → `CustomSelect`; nhập link/ảnh →
  `Modal` + `Input` thay `window.prompt`; lỗi file → toast i18n.

### A5 · Đăng ký sự kiện — `/admin/events/[id]/registrations` · TB · S · phụ thuộc T0
- File: `components/admin/events/EventRegistrationsRoute.tsx`, `EventRegistrations.tsx`,
  `hooks/events/useEventRegistrations.ts`
- Lỗi: 12; legacy `ManagementTable`, `PaginationControls`; query key viết cứng; 2 toast lỗi chung.
- Áp dụng: P5, P3, P4, P2.
- Việc: bảng → `SheetTable`; key → `queryKeys.events.registrations`; thêm/xóa đăng ký qua `execute`.

### A6 · Khoa / Ngành / Lớp — `/admin/academic/[kind]` · TB · M · phụ thuộc T0
- File: `components/admin/academic/AcademicManagement.tsx`, `hooks/academic/useAcademicManagement.ts`
- Lỗi: 12 (3 nút, 3 input, 2 toast lỗi chung); legacy đủ 3 component.
- Áp dụng: P5 (cột theo `kind`), P6, P2.
- Việc: copy khuôn Roles; form trong `OpsDetailDrawer`; hook bỏ `try/catch`, dùng `execute`.

### A7 · Tiêu chí — `/admin/criteria` · TB · M · phụ thuộc T0
- File: `components/admin/criteria/CriteriaManagement.tsx`, `CriteriaFilters.tsx`, `CriteriaForm.tsx`,
  `hooks/criteria/useCriteriaManagement.ts` (dùng `useCrudManagement`)
- Lỗi: 15 (6 input, 5 nút); legacy đủ 3 component.
- Áp dụng: P5, P3 (bộ lọc → URL), P6, P7.

### A8 · Học kỳ — `/admin/semesters` · TB · M · phụ thuộc T0
- File: `components/admin/semesters/SemestersManagement.tsx`, `SemesterFilters.tsx`, `SemesterForm.tsx`,
  `hooks/semesters/useSemesterManagement.ts`
- Lỗi: 16; legacy; chọn nhiều bằng `SelectionCheckbox`.
- Áp dụng: như A7 + cột checkbox của `SheetTable` (T0).

### A9 · Tổ chức — `/admin/organizers` · TB · M · phụ thuộc T0
- File: `components/admin/organizers/OrganizersManagement.tsx`, `hooks/organizers/useOrganizerManagement.ts`
- Lỗi: 14 (3 input, 4 nút; hook có 1 chuỗi tiếng Việt).
- Áp dụng: như A8; chuỗi trong hook → `management-messages.ts` (`organizerMessages`).

### A10 · Điểm danh – danh sách sự kiện — `/admin/attendance` · TB · S · phụ thuộc T0
- File: `components/admin/attendance/AttendanceEvents.tsx`, `hooks/attendance/useAttendanceEvents.ts`
- Lỗi: 4 (từ component chung); legacy `AdminPageHeader`, `PaginationControls`.
- Áp dụng: P5, P3.

### A11 · Điểm danh – phiên — `/admin/attendance/[id]` · TB · M · phụ thuộc T0
- File: `components/admin/attendance/AttendanceWorkspace.tsx`, `AttendanceImportAction.tsx`,
  `AttendanceCameraScanner.tsx`, `hooks/attendance/useAttendanceWorkspace.ts`, `useAttendanceImport.ts`
- Lỗi: 21 (9 nút, 2 input; scanner có 4 nhãn mặc định tiếng Việt; 2 toast lỗi chung); 2 `<table>`.
- Áp dụng: P5, P7, P8 (bỏ nhãn mặc định trong props, lấy từ `attendance-messages.ts`), P2 (import file).

### A12 · Điểm rèn luyện – danh sách — `/admin/conduct-scores` · TB · M · phụ thuộc T0
- File: `components/admin/conduct-scores/ConductScoresManagement.tsx`, `BulkAdjustmentAction.tsx`,
  `hooks/conduct-score/useConductScores.ts`, `useBulkConductScoreAdjustment.ts`
- Lỗi: 18 (6 nút, 5 input, 3 query key viết cứng); `<table>`; legacy `PaginationControls`.
- Áp dụng: P5, P3, P4 (`queryKeys.conductScores`), P6 (điều chỉnh hàng loạt trong `OpsDetailDrawer`), P2.

### A13 · Điểm rèn luyện – chi tiết — `/admin/conduct-scores/[studentId]` · TB · S
- File: `components/admin/conduct-scores/ConductScoreDetails.tsx`,
  `components/conduct-scores/ConductScoreReport.tsx`
- Lỗi: 10 (4 nút, 4 input/textarea).
- Áp dụng: P7, P6; `ConductScoreReport` làm một lần cho A1/A13/S2.

### A14 · Báo cáo — `/admin/reports` · Thấp · M · phụ thuộc T0
- File: `components/admin/reports/ReportsManagement.tsx`
- Lỗi: 7; `useQuery` trong component; `<table>`; legacy `PaginationControls`.
- Áp dụng: P1 (tạo `hooks/reports/useStudentReport.ts`), P4 (`queryKeys.reports`), P3, P5.

### A15 · Quyền — `/admin/permissions` · Thấp · S
- File: `components/admin/permissions/PermissionsManagement.tsx` — 1 input thô → `Input` (P7).

---

## Nhóm S — Sinh viên

### S1 · Khiếu nại — `/appeals` · Cao · M
- File: `components/student/StudentAppeals.tsx`, `hooks/appeals/useStudentAppeals.ts`
- Lỗi: 40 (19 chuỗi, 18 ternary, 2 nút, 1 input).
- Áp dụng: P8 (dùng `appeal-messages.ts` của A2), P6 (form gửi khiếu nại trong `Modal`), P2 (gửi + upload
  ảnh qua `execute`, lỗi kích thước/loại file hiển thị message server), P7.

### S2 · Điểm rèn luyện của tôi — `/conduct-scores` · Thấp · S · phụ thuộc A12, A13
- File: `components/student/conduct-scores/MyConductScores.tsx`, `hooks/conduct-score/useConductScores.ts`
- Lỗi: 2 (query key) — đóng sau A12.

### S3 · Sự kiện — `/events` · TB · M · phụ thuộc T0
- File: `components/student/StudentEvents.tsx`, `hooks/events/useStudentEvents.ts`
- Lỗi: 12 (8 nút, 1 input); legacy `PaginationControls`.
- Áp dụng: P7, P3 (bộ lọc trên URL), P2 (đăng ký/hủy qua `execute`).

### S4 · Chi tiết sự kiện — `/events/[slug]` · TB · S
- File: `app/(dashboard)/events/[slug]/page.tsx`
- Lỗi: 8 (3 chuỗi, 2 ternary, 3 nút); `useQuery` + 2 `useMutation` viết trong page.
- Áp dụng: P1 (tạo `hooks/events/useStudentEventDetail.ts`, key `queryKeys.studentEvents.detail`),
  P2 (đăng ký/hủy qua `execute`), P8, P7.

### S5 · Check-in — `/events/check-in` · Thấp · S
- File: `components/student/StudentCheckIn.tsx` — 2 nút → `Button` (P7); lỗi định vị qua i18n.

### S6 · Quét QR — `/qr-scan` · Thấp · S
- File: `components/student/StudentQrScanner.tsx` — gọi `attendanceService` trực tiếp.
- Áp dụng: P1 (tạo `hooks/attendance/useQrAttempt.ts`), P2, P7.

### S7 · Lịch — `/schedule` · Thấp · S
- File: `components/student/StudentSchedule.tsx` — 6 nút → `Button`/`IconButton`; lưới lịch giữ `<table>`
  với `design-ignore` có lý do (P5).

### S8 · Hồ sơ — `/profile` · Thấp · S
- File: `components/student/StudentProfile.tsx`, `hooks/users/useStudentProfile.ts`
- Lỗi: 5 (4 input, 1 nút). Áp dụng: P7, P6 (lỗi cạnh field), P2 (lưu qua `execute`).

### S9 · Thông báo — `/notifications` · Thấp · S · phụ thuộc T0
- File: `components/student/StudentNotificationsPage.tsx` — 2 nút; legacy `PaginationControls`.

---

## Nhóm C — Chung

### C1 · Đăng nhập — `/admin`, `/login` · TB · S
- File: `app/(auth)/admin/page.tsx`, `components/auth/AuthSplitShell.tsx`, `hooks/auth/useAdminLogin.ts`
- Lỗi: 7. `/login` đã dùng `useApi`; `/admin` (`useAdminLogin`) còn `try/catch` + chuỗi viết cứng.
- Áp dụng: P2 (đổi `useAdminLogin` sang `execute` để hiện "Account is disabled",
  "Account does not have management permissions"), P8.

### C2 · Tiêu đề trang, trang offline · TB · S
- File: `components/layout/RouteTitle.tsx` (28 chuỗi), `app/offline/page.tsx` (6).
- Áp dụng: P8 — map route → key `routeTitles.*` trong `messages.ts`.

### C3 · Sidebar AdminShell / StudentShell · TB · M
- File: `components/admin/AdminShell.tsx` (15 nút), `components/student/StudentShell.tsx` (5).
- Áp dụng: P7 — thêm `tone="sidebar"` cho `IconButton`/`Button` trong `components/ui`, rồi thay nút.

### Z1 · Dọn legacy + chặn CI · TB · S · phụ thuộc tất cả
- Xóa `ManagementTable`, `PaginationControls`, `AdminPageHeader`, `TableState`, `SelectionCheckbox`,
  `management-styles.ts`.
- CI chạy `npm run lint:design` toàn bộ, 0 lỗi.

---

## Bảng tạo task trên Plane

| ID | Trang | Mẫu áp dụng | Lỗi | Ưu tiên | Ước lượng | Phụ thuộc |
|---|---|---|---|---|---|---|
| T0 | Nền tảng dùng chung | P2 P4 P5 P7 | 10+ | Cao | M | — |
| A1 | Tổng quan | P8 P5 P7 | 57 | Cao | M | — |
| A2 | Khiếu nại (admin) | P8 P3 P4 P5 P6 P2 P9 | 53 | Cao | M | — |
| A3 | Sự kiện | P1 P3 P5 P6 P7 P8 | ~30 | Cao | L | T0, A4 |
| A4 | Trình soạn thảo | P7 P6 P8 | 22 | TB | M | — |
| A5 | Đăng ký sự kiện | P5 P3 P4 P2 | 12 | TB | S | T0 |
| A6 | Khoa/Ngành/Lớp | P5 P6 P2 | 12 | TB | M | T0 |
| A7 | Tiêu chí | P5 P3 P6 P7 | 15 | TB | M | T0 |
| A8 | Học kỳ | P5 P3 P6 P7 | 16 | TB | M | T0 |
| A9 | Tổ chức | P5 P3 P6 P7 P8 | 14 | TB | M | T0 |
| A10 | Điểm danh – DS | P5 P3 | 4 | TB | S | T0 |
| A11 | Điểm danh – phiên | P5 P7 P8 P2 | 21 | TB | M | T0 |
| A12 | ĐRL – danh sách | P5 P3 P4 P6 P2 | 18 | TB | M | T0 |
| A13 | ĐRL – chi tiết | P7 P6 | 10 | TB | S | — |
| A14 | Báo cáo | P1 P4 P3 P5 | 7 | Thấp | M | T0 |
| A15 | Quyền | P7 | 1 | Thấp | S | — |
| S1 | Khiếu nại (SV) | P8 P6 P2 P7 | 40 | Cao | M | A2 (file i18n) |
| S2 | ĐRL của tôi | P4 | 2 | Thấp | S | A12, A13 |
| S3 | Sự kiện (SV) | P7 P3 P2 | 12 | TB | M | T0 |
| S4 | Chi tiết sự kiện | P1 P2 P8 P7 | 8 | TB | S | — |
| S5 | Check-in | P7 | 2 | Thấp | S | — |
| S6 | Quét QR | P1 P2 P7 | 2 | Thấp | S | — |
| S7 | Lịch | P7 | 6 | Thấp | S | — |
| S8 | Hồ sơ | P7 P6 P2 | 5 | Thấp | S | — |
| S9 | Thông báo | P7 | 5 | Thấp | S | T0 |
| C1 | Đăng nhập | P2 P8 | 7 | TB | S | — |
| C2 | Tiêu đề, offline | P8 | 34 | TB | S | — |
| C3 | Sidebar 2 shell | P7 | 20 | TB | M | — |
| Z1 | Dọn legacy + CI | — | — | TB | S | tất cả |

Thứ tự: T0 song song với A1, A2, C2 (không phụ thuộc T0) → S1 → A3+A4 → A6–A9 (cùng khuôn) →
A5, A10–A14 → S3–S9, C1, C3 → Z1.

Script không bắt được (kiểm tra tay): chuỗi tiếng Anh viết cứng không kèm ternary, nhãn truyền qua biến,
skeleton khi tải, focus/hover, bố cục mobile.
