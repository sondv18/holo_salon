# HOLO Salon

Phần mềm quản lý quán cắt tóc, salon tóc nam và nữ cho quán **khách vãng lai** (không đặt lịch): **bảng xoay tua thợ**, phiếu dịch vụ nhập khi cắt xong, tiền công thợ, thu chi, báo cáo. Chạy trên máy Windows không cần mạng (điện thoại, máy tính bảng trong quán vào qua Wi-Fi) hoặc trên VPS gắn tên miền.

Giấy phép: GPL-3.0-or-later. Cùng khuôn với HOLO POS và HOLO Content.

## Cách quán dùng

```
Cắt xong → chọn thợ → chọn dịch vụ → thu tiền → Lưu phiếu → bảng xoay tua tự cập nhật
```

Quy tắc xoay tua, phiếu, tiền công: [docs/02-dac-ta.md](docs/02-dac-ta.md). Kế hoạch các giai đoạn: [docs/03-ke-hoach.md](docs/03-ke-hoach.md).

## Trạng thái

Bản 0.1.0: bảng xoay tua thợ (vào ca, nghỉ tạm, ra ca, kéo thả có lý do, lịch sử), màn hình TV `/board`, phiếu dịch vụ (thợ phụ, tip, giảm giá, nhiều cách trả, VietQR, in phiếu), khách hàng, thu chi, tiền công thợ (hoa hồng, tip, lương cứng theo ngày, thưởng, phạt, tạm ứng, chốt kỳ), báo cáo, nhân viên không phải thợ (thu ngân, quản lý), đăng nhập và phân quyền 4 vai trò, sáng/tối, đổi màu, menu ngang/dọc, tiếng Việt/English, bản Windows (launcher, bộ cài) và bản VPS (Docker + Caddy).

## Chạy khi phát triển

Cần Node 26 và pnpm 10.

```bash
pnpm install
pnpm dev          # máy chủ :47950 (tsx watch) + giao diện Vite :5180
pnpm typecheck && pnpm lint && pnpm test
pnpm build        # apps/web/dist + apps/server/dist/main.cjs
```

Chạy bản đã build:

```bash
SL_WEB_DIR=apps/web/dist node apps/server/dist/main.cjs
```

Mở trình duyệt tại địa chỉ máy chủ in ra, tạo tài khoản chủ quán.

## Cài trên VPS

```bash
curl -fsSL https://raw.githubusercontent.com/sondv18/holo_salon/main/deploy/install.sh -o install.sh
sudo bash install.sh
```

Docker + Caddy (HTTPS tự động), sao lưu hằng ngày. Chi tiết: [docs/04-cai-dat-vps.md](docs/04-cai-dat-vps.md).

## Biến môi trường

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `SL_DATA_DIR` | Thư mục dữ liệu (`salon.db`, `secret.key`, log) | `%LOCALAPPDATA%\SalonHoloAI\data` hoặc `~/.local/share/SalonHoloAI/data` |
| `SL_PORT` | Cổng | 47950 (chế độ máy tự tìm cổng trống) |
| `SL_WEB_DIR` | Thư mục giao diện đã build | — |
| `SL_SECRET` | Chuỗi bí mật để mã hóa thông tin nhạy cảm (nên đặt trên VPS); nếu trống tự sinh `secret.key` | — |
| `SL_MODE` | `desktop` hoặc `server` (VPS) | desktop |
| `SL_PUBLIC_HOSTS` | Tên miền được phép (chế độ server) | — |
| `SL_SETUP_TOKEN` | Mã bắt buộc khi tạo tài khoản chủ trên VPS | sinh ngẫu nhiên, in ra log và file `setup-token.txt` |
| `SL_HOST`, `SL_ALLOW_LAN` | Địa chỉ lắng nghe (server); cho máy khác trong LAN truy cập (desktop) | 127.0.0.1 ở desktop, 0.0.0.0 ở server |
| `SL_SECURE_COOKIE`, `SL_TRUST_PROXY` | Cookie chỉ qua HTTPS; IP proxy tin cậy (sau Caddy/Nginx) | 1; loopback,uniquelocal |
| `SL_BACKUP_DIR`, `SL_BACKUP_KEEP` | Thư mục sao lưu hằng ngày; số bản giữ lại | `<dữ liệu>/backups`; 14 |

## Cấu trúc

```
apps/server     Fastify 5 + node:sqlite, API /api/v1
apps/web        React 19 + Vite + Tailwind 4 + TanStack Query
packages/shared Kiểu dữ liệu, Zod, vai trò/quyền, bản dịch
tests           Test API bằng vitest
docs            Mô tả, đặc tả, kế hoạch
```

Tài liệu chi tiết: [docs/README.md](docs/README.md).

## Miễn trừ trách nhiệm, điều khoản bổ sung, bảo mật

HOLO Salon được cung cấp **nguyên trạng, không có bảo hành**. Tác giả chỉ chịu trách nhiệm về bản phát hành chính thức tại kho mã này; **bản do người khác sửa đổi, đóng gói lại hoặc tải từ nguồn khác thuộc trách nhiệm của người sửa đổi, phân phối**, kể cả lỗi bảo mật do họ gây ra.

- [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md): miễn trừ trách nhiệm (tiếng Việt, có tóm tắt tiếng Anh).
- [DIEU-KHOAN-BO-SUNG.md](DIEU-KHOAN-BO-SUNG.md): điều khoản bổ sung theo Điều 7 GPL-3 (bản sửa đổi phải ghi rõ, không dùng tên và thương hiệu HOLO, bồi hoàn).
- [SECURITY.md](SECURITY.md): cơ chế bảo mật và cách báo lỗ hổng (báo riêng, không mở issue công khai).

The additional terms under GPLv3 section 7 in `DIEU-KHOAN-BO-SUNG.md` apply to this program and all modified versions.
