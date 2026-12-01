---
name: create-pr
description: Quy tắc tạo Pull Request cho repo này (tiêu đề tiếng Việt đầy đủ theo dạng type[Module-PLANE-ID], mô tả bắt buộc có Plane ID). Dùng khi được yêu cầu tạo PR, "tạo PR", "mở pull request", hoặc trước khi chạy `gh pr create`.
---

# Quy tắc tạo Pull Request

Viết tiêu đề và mô tả PR bằng **tiếng Việt rõ ràng, đầy đủ dấu**. Thuật ngữ kỹ thuật (tên
component, hook, API) giữ nguyên tiếng Anh.

## 1. Tiêu đề PR

Định dạng:

```
<type>[<Module>-<PLANE-ID>]: <Mô tả tổng quát, tiếng Việt đầy đủ>
```

- `type`: `feat`, `fix`, `refactor`, `docs`, `style`, `chore`, `test`, `perf`.
- `Module`: tên module/khu vực chính bị ảnh hưởng, viết hoa chữ đầu (ví dụ `Events`, `Users`,
  `Appeals`, `Sidebar`, `Auth`).
- `PLANE-ID`: mã công việc trên Plane, dạng `DNCNTT-<số>`.
- Phần mô tả sau dấu `:` phải **tổng quát toàn bộ PR** (không chỉ một thay đổi nhỏ), đủ ý, có
  dấu, không viết tắt khó hiểu, không kết thúc bằng dấu chấm.

Ví dụ:

- `feat[Events-DNCNTT-5]: Sửa lỗi trang sự kiện và chuẩn hoá bộ lọc, bảng dữ liệu`
- `fix[Users-DNCNTT-12]: Khắc phục lỗi phân trang danh sách sinh viên khi đổi bộ lọc`

Không dùng: tiêu đề tiếng Anh, tiêu đề thiếu Plane ID, mô tả mơ hồ như "update code", "fix bug".

## 2. Mô tả PR

Bắt buộc có dòng đầu tiên:

```
Plane ID: DNCNTT-<số>
```

Sau đó, theo thứ tự:

1. **Tóm tắt**: gạch đầu dòng các thay đổi chính (tiếng Việt).
2. **Cách kiểm tra** (checklist `- [ ]`): các bước để reviewer xác nhận.
3. **Lưu ý** (nếu có): ảnh hưởng rộng, thay đổi hành vi, việc chưa làm.

Cuối mô tả thêm dòng attribution theo hướng dẫn của phiên làm việc (nếu có).

## 3. Quy trình

1. Xác định Plane ID: lấy từ tên nhánh, commit gần nhất, hoặc hỏi người dùng. **Không tự bịa ID**;
   thiếu ID thì hỏi trước khi tạo PR.
2. `git status`, `git log main..HEAD --oneline` để nắm toàn bộ thay đổi của nhánh (không chỉ
   commit cuối).
3. Đảm bảo nhánh đã push, rồi tạo PR với base `main`:

   ```bash
   gh pr create --base main --title "<tiêu đề>" --body "$(cat <<'EOF'
   Plane ID: DNCNTT-<số>

   ## Tóm tắt
   - ...

   ## Cách kiểm tra
   - [ ] ...
   EOF
   )"
   ```

4. Trả link PR cho người dùng. Không bật auto-merge nếu người dùng không yêu cầu.

## 4. Tên nhánh

Nên chứa Plane ID và mô tả ngắn, dạng `<type>/<PLANE-ID>-<mo-ta-ngan>`
(ví dụ `feat/DNCNTT-5-rich-text-editor`). Nếu nhánh hiện tại không khớp nội dung PR, nhắc người
dùng trước khi tạo PR.
