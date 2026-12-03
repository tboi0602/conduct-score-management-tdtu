<div align="center">
  <img src="client/public/images/logo.png" alt="TDTU" width="118" />
  <h1>TDTU Conduct Score Management System</h1>
  <p><strong>Nền tảng quản lý điểm rèn luyện, sự kiện và điểm danh sinh viên theo thời gian thực</strong></p>
  <p>
    Một hệ thống thống nhất cho sinh viên, Ban tổ chức, Công tác sinh viên và quản trị viên — từ đăng ký sự kiện đến điểm danh, đối soát và chốt điểm rèn luyện.
  </p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-14-111827?style=flat-square&logo=next.js" alt="Next.js 14" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis" />
    <img src="https://img.shields.io/badge/RabbitMQ-EDA-FF6600?style=flat-square&logo=rabbitmq&logoColor=white" alt="RabbitMQ" />
    <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose" />
  </p>
</div>

---

## Một hệ thống cho toàn bộ hành trình rèn luyện

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>Sinh viên</h3>
      <p>Tìm kiếm và đăng ký sự kiện, quét QR điểm danh có kiểm tra vị trí, xem lịch học, thông báo, khiếu nại và kết quả điểm rèn luyện.</p>
    </td>
    <td width="33%" valign="top">
      <h3>Ban tổ chức</h3>
      <p>Quản lý sự kiện, sức chứa và danh sách đăng ký; mở phiên QR động; quét barcode, nhập MSSV hoặc import Excel cho sự kiện online.</p>
    </td>
    <td width="33%" valign="top">
      <h3>Công tác sinh viên</h3>
      <p>Quản lý sinh viên trong khoa, lớp học, nhân sự tổ chức, điểm danh, điều chỉnh và chốt điểm rèn luyện.</p>
    </td>
  </tr>
</table>

### Điểm nổi bật

- **Điểm danh đa phương thức:** QR động, barcode MSSV, nhập thủ công và import Excel.
- **Xử lý bất đồng bộ:** Transactional Outbox, RabbitMQ, retry queue, DLQ và worker có thể mở rộng độc lập.
- **Chống ghi trùng:** Redis idempotency kết hợp unique constraint PostgreSQL.
- **Kiểm tra vị trí:** GPS, độ chính xác thiết bị và công thức Haversine.
- **Realtime:** Server-Sent Events cập nhật kết quả điểm danh cho sinh viên và Ban tổ chức.
- **Conduct Score ledger:** bút toán sự kiện, điều chỉnh, đảo điểm, giới hạn tiêu chí, chốt và mở lại bảng điểm.
- **RBAC động:** vai trò và permission được cấu hình trong hệ thống, dữ liệu giới hạn theo khoa.
- **Song ngữ và PWA:** giao diện Việt/Anh, responsive, manifest, service worker và hàng đợi sự cố ngoại tuyến.
- **Quan sát hệ thống:** health check, structured log, Prometheus metrics và Grafana.

## Kiến trúc hệ thống

```mermaid
flowchart LR
    U[Web / PWA] --> N[Nginx]
    N --> C[Next.js Client]
    N --> API[Express API x2]

    API -->|đọc, ghi, Outbox| P[(PostgreSQL)]
    API <--> R[(Redis)]
    API -->|phát sự kiện Outbox| Q[RabbitMQ]
    Q --> W[Attendance Worker x2]
    W -->|ghi kết quả| P
    W <--> R
    API -. SSE .-> U

    linkStyle default stroke:#8a9ab0,stroke-width:1.5px
```

Luồng điểm danh QR được tiếp nhận nhanh bằng HTTP `202`. API ghi `AttendanceScanRequest` và `OutboxEvent` trong cùng transaction; worker sau đó kiểm tra QR, đăng ký, GPS và idempotency trước khi ghi `AttendanceRecord` và phát kết quả realtime.

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Client | Next.js 14 App Router, React 18, Tailwind CSS, TanStack Query, Tiptap, Recharts |
| API | Node.js, Express, TypeScript strict, Zod |
| Database | PostgreSQL 16, Prisma ORM |
| Cache & realtime | Redis, Pub/Sub, SSE |
| Message broker | RabbitMQ, Confirm Channel, retry queue, DLQ |
| Proxy | Nginx reverse proxy, load balancing, TLS, rate limiting |
| Observability | Prometheus, Grafana, structured logging |
| Testing | Vitest, k6, PostgreSQL/Redis/RabbitMQ thật trong Docker |

## Chuẩn bị chung

- Docker Desktop (Docker Compose v2) đang chạy.
- Node.js 20 trở lên và npm (chỉ cần cho chế độ phát triển).

Các lệnh bên dưới chạy trong PowerShell, tại thư mục gốc của repository trừ khi có `cd`.

Tạo file `.env.docker` (không được commit) rồi thay các mật khẩu và secret mẫu:

```powershell
Copy-Item .env.example .env.docker
```

> Khi đổi `POSTGRES_PASSWORD`, `REDIS_PASSWORD` hoặc `RABBITMQ_PASSWORD`, sửa luôn mật khẩu nằm trong `DATABASE_URL`, `REDIS_URL`, `RABBITMQ_URL` cho khớp.

Chọn **một** trong hai cách chạy dưới đây.

## Cách 1: Chạy toàn bộ bằng Docker

```powershell
docker compose --env-file .env.docker up -d --build
```

Compose khởi động PostgreSQL, Redis, RabbitMQ, chạy migration và seed dữ liệu mẫu, sau đó chạy hai API, worker, client, Nginx, Prometheus và Grafana.

| Dịch vụ | Địa chỉ mặc định |
|---|---|
| Ứng dụng qua Nginx | <http://localhost> |
| Health API | <http://localhost/health> |
| RabbitMQ Management | <http://localhost:15672> |
| Prometheus | <http://localhost:9090> |
| Grafana | <http://localhost:3001> |

Các cổng `80`, `443`, `5432`, `6379`, `5672`, `15672`, `3001` và `9090` phải còn trống, hoặc được đổi trong `.env.docker`.

```powershell
docker compose --env-file .env.docker ps
```

```powershell
docker compose --env-file .env.docker logs -f api worker client
```

Dừng hệ thống nhưng giữ dữ liệu:

```powershell
docker compose --env-file .env.docker down
```

> Chỉ thêm `-v` khi chủ động muốn xóa toàn bộ Docker volume và dữ liệu.

## Cách 2: Chạy để phát triển

PostgreSQL, Redis và RabbitMQ chạy bằng Docker; API, worker và client chạy trực tiếp trên máy.

### 1. Khởi động hạ tầng

```powershell
docker compose --env-file .env.docker up -d postgres redis rabbitmq
```

> Nếu máy đã có PostgreSQL chiếm cổng `5432`, đặt `POSTGRES_PORT=5433` trong `.env.docker` và dùng cổng đó trong `DATABASE_URL`.

### 2. Tạo file môi trường cho server và client

```powershell
Copy-Item server/.env.example server/.env
```

```powershell
Copy-Item client/.env.example client/.env.local
```

Trong `server/.env`, sửa các giá trị sau cho khớp với `.env.docker`:

```dotenv
DATABASE_URL=postgresql://<POSTGRES_USER>:<POSTGRES_PASSWORD>@127.0.0.1:<POSTGRES_PORT>/<POSTGRES_DB>?schema=public
REDIS_URL=redis://:<REDIS_PASSWORD>@127.0.0.1:6379
RABBITMQ_URL=amqp://<RABBITMQ_USER>:<RABBITMQ_PASSWORD>@127.0.0.1:5672
CLIENT_ORIGIN=http://localhost:3001
JWT_SECRET=<chuỗi ngẫu nhiên>
ATTENDANCE_QR_SECRET=<chuỗi ngẫu nhiên, tối thiểu 32 ký tự>
```

`client/.env.local` dùng được ngay với `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000`.

Đăng nhập Google là tùy chọn: đặt `GOOGLE_CLIENT_ID` trong `server/.env` và `NEXT_PUBLIC_GOOGLE_CLIENT_ID` trong `client/.env.local`.

### 3. Cài đặt và chuẩn bị database (lần đầu)

```powershell
cd server
npm.cmd install
npm.cmd run prisma:generate
npm.cmd run prisma:deploy
npm.cmd run seed:local
cd ../client
npm.cmd install
cd ..
```

Seed tạo dữ liệu học vụ, sự kiện, sinh viên mẫu và tài khoản quản trị `admin@tdtu.edu.vn`; mật khẩu mẫu xem trong `server/prisma/seeds/auth.seed.ts`. Seed lỗi vẫn kết thúc bình thường, nên kiểm tra log có dòng `All seed data completed successfully`.

### 4. Chạy ba tiến trình, mỗi tiến trình một terminal

API, cổng 3000:

```powershell
cd server; npm.cmd run dev
```

Worker điểm danh:

```powershell
cd server; npm.cmd run dev:worker
```

Client, cổng 3001:

```powershell
cd client; npm.cmd run dev
```

Mở <http://localhost:3001>.

### Sau khi kéo code mới

Dừng API và worker, rồi chạy:

```powershell
cd server
npm.cmd install
npm.cmd run prisma:generate
npm.cmd run prisma:deploy
cd ../client
npm.cmd install
cd ..
```

Khi tự thay đổi schema Prisma, tạo migration mới bằng `npm.cmd run prisma:migrate:local` trong `server`.

### Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `EPERM` khi chạy `prisma:generate` | API hoặc worker đang giữ file engine của Prisma: dừng chúng rồi chạy lại |
| Không kết nối được database, Redis hoặc RabbitMQ | Kiểm tra container đang chạy và mật khẩu, cổng trong `server/.env` khớp `.env.docker` |
| Cổng `3001` đã bị chiếm | Grafana của cách 1 cũng dùng cổng này: dừng cụm Docker hoặc đổi `GRAFANA_PORT` |
| Client báo `Cannot find module` sau khi build | Dừng `npm run dev`, xóa thư mục `client/.next` rồi chạy lại |

## Kiểm thử điểm danh và hiệu suất

### 1. Khởi động cụm Docker kiểm thử (Lần đầu hoặc khi sửa code Backend/Client)

Sử dụng file override `docker-compose.attendance-test.yml` để áp dụng cấu hình Nginx riêng cho k6 test (rate limit 3.000 req/s), nâng giới hạn Redis rate limit cho manager và bật sẵn Prometheus/Grafana:

```powershell
docker compose --env-file .env.docker `
  -f docker-compose.yml `
  -f docker-compose.attendance-test.yml `
  up -d --build
```

### 2. Thực thi kịch bản kiểm thử (Lần sau)

* **Trường hợp A — Docker đã chạy sẵn ở nền**:
  ```powershell
  # Chạy toàn bộ Unit, Integration, QR 1.000 sinh viên và Barcode 2/3 scanner
  .\run-attendance-tests.cmd

  # Hoặc chạy thử nhanh với fixture nhỏ (20 sinh viên)
  .\run-attendance-tests.cmd -StudentCount 20
  ```

* **Trường hợp B — Khi bật lại Docker sau khi đã tắt (Không cần `--build` lại)**:
  ```powershell
  docker compose --env-file .env.docker `
    -f docker-compose.yml `
    -f docker-compose.attendance-test.yml `
    up -d
  ```

* **Trường hợp C — Dừng toàn bộ cụm Docker**:
  ```powershell
  docker compose --env-file .env.docker down
  ```

### 3. Xuất báo cáo nghiệm thu `.docx`

Mỗi lần chạy script `run-attendance-tests.cmd` sẽ tự động đối soát dữ liệu và xuất báo cáo Word duy nhất lưu tại:

```text
Docs/testing-results/<run-id>/ATTENDANCE_TEST_REPORT.docx
```

## Kiểm tra mã nguồn

```powershell
# Client
cd client
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run build

# Server
cd ../server
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run typecheck:tests
npm.cmd run build:check
```

`build:check` biên dịch vào thư mục tạm và tự dọn, hữu ích khi `server/dist` đang được tiến trình development sử dụng.

## Cấu trúc repository

```text
smart-conduct-score-management-system/
├── client/                  # Next.js Web/PWA cho Student và Admin
├── server/
│   ├── prisma/              # Schema, migrations và seed
│   ├── src/
│   │   ├── modules/         # Module nghiệp vụ
│   │   ├── routes/          # REST routes và middleware composition
│   │   ├── rabbitmq/        # Connection, topology, publisher, consumer
│   │   ├── redis/           # Connection và stores
│   │   └── workers/         # Attendance consumer
│   └── tests/attendance/    # Unit, integration và k6
├── docker/                  # Nginx, PostgreSQL, Redis, Prometheus, Grafana
├── scripts/                 # Test runner và script vận hành
├── Docs/                    # Báo cáo kiểm thử được sinh ra
└── docker-compose.yml       # Topology hệ thống đầy đủ
```

## Tài liệu kỹ thuật

- [Quy tắc chung của repository](AGENTS.md)
- [Quy tắc phía server](server/AGENTS.md)
- [Quy tắc phía client](client/AGENTS.md)

## Nguyên tắc dữ liệu và bảo mật

- PostgreSQL là nguồn dữ liệu chuẩn; Redis không thay thế dữ liệu nghiệp vụ lâu dài.
- Refresh session được lưu phía server trong Redis; không ghi token hoặc secret vào log.
- Client không quyết định role, permission hoặc phạm vi khoa.
- Mọi thao tác quản lý đều được kiểm tra permission và phạm vi tại server.
- HTML mô tả sự kiện được sanitize trước khi lưu.
- QR token, tọa độ đầy đủ, mật khẩu và token OAuth không xuất hiện trong báo cáo kiểm thử.

---

<div align="center">
  <strong>Tôn Đức Thắng University · Conduct Score Management</strong><br />
  <sub>Event-driven attendance · Realtime operations · Verifiable conduct score</sub>
</div>
