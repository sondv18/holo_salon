# 04 · Cài đặt trên VPS (Docker + Caddy)

Chạy HOLO Salon trên một máy chủ riêng có tên miền, HTTPS tự động. Cả đội đăng nhập qua trình duyệt.

## Cần chuẩn bị

- VPS Ubuntu 22.04/24.04 hoặc Debian 12, tối thiểu 1 CPU, 1 GB RAM, 10 GB ổ đĩa.
- Một tên miền (vd. `salon.quan.vn`) đã trỏ bản ghi **A** về IP của VPS.
- Mở cổng **80** và **443** trên tường lửa (Caddy cần cổng 80 để xin chứng chỉ HTTPS).

## Cài đặt nhanh

```bash
curl -fsSL https://raw.githubusercontent.com/sondv18/holo_salon/main/deploy/install.sh -o install.sh
sudo bash install.sh
```

Lệnh này:
1. Cài Docker nếu máy chưa có.
2. Tạo thư mục `/opt/salon-holoai`, hỏi tên miền, tạo file `.env` với một `SL_SECRET` ngẫu nhiên.
3. Tải `docker-compose.yml`, `Caddyfile`, `backup-now.sh`, kéo ảnh `ghcr.io/sondv18/holo_salon` và khởi động.
4. In ra **mã khởi tạo lần đầu**.

Mở `https://<tên miền>`, nhập mã khởi tạo, tạo tài khoản chủ. Mã tự xóa sau khi dùng.

> **Giữ `SL_SECRET` cẩn thận.** Chuỗi này mã hóa các thông tin nhạy cảm của quán. Chép nó ra trình quản lý mật khẩu và đừng đổi.

## Thư mục trên VPS

```
/opt/salon-holoai/
  .env                 cấu hình (tên miền, SL_SECRET, phiên bản)
  docker-compose.yml
  Caddyfile
  backup-now.sh        sao lưu ngay
  data/                cơ sở dữ liệu salon.db, nhật ký
  backup/              bản sao lưu tự động
  caddy-data/          chứng chỉ HTTPS
```

## Cấu hình (`.env`)

| Biến | Ý nghĩa |
|---|---|
| `SL_DOMAIN` | Tên miền truy cập |
| `SL_SECRET` | Khóa mã hóa thông tin nhạy cảm |
| `SL_VERSION` | `latest`, hoặc ghim phiên bản như `0.1` / `0.1.0` |
| `SL_BACKUP_KEEP` | Số bản sao lưu hằng ngày giữ lại (mặc định 14) |

Sửa xong chạy `docker compose up -d` để áp dụng.

## Việc thường làm

```bash
cd /opt/salon-holoai
docker compose ps                         # trạng thái
docker compose logs -f app                # nhật ký
docker compose pull && docker compose up -d   # cập nhật bản mới
./backup-now.sh                           # sao lưu ngay
```

Chạy lại `sudo bash install.sh` cũng là cập nhật: giữ nguyên `.env` và dữ liệu.

## Sao lưu và khôi phục

- Tự sao lưu **mỗi ngày** vào `backup/` (`salon-YYYYMMDD-HHMMSS-hang-ngay.db`), giữ 14 bản.
- Tự sao lưu **trước khi nâng cấp** cấu trúc dữ liệu (`…-truoc-nang-cap.db`).
- Nên chép thư mục `backup/` sang nơi khác (rclone lên Google Drive, S3…), kèm `SL_SECRET`.

Khôi phục:

```bash
cd /opt/salon-holoai
docker compose stop app
mv data/salon.db data/salon.db.hong
rm -f data/salon.db-wal data/salon.db-shm
cp backup/salon-20261215-030000-hang-ngay.db data/salon.db
chown 1000:1000 data/salon.db
docker compose start app
```

## Tự build ảnh thay vì kéo từ GHCR

```bash
git clone https://github.com/sondv18/holo_salon.git && cd holo_salon
docker build -t salon-holoai .
```

Rồi đặt `SL_IMAGE=salon-holoai` và `SL_VERSION=latest` trong `.env`.

## Bảo mật đã có sẵn

- Ứng dụng không mở cổng ra ngoài; chỉ Caddy (HTTPS) truy cập được.
- Chỉ nhận đúng tên miền khai báo (chống DNS rebinding); cookie chỉ gửi qua HTTPS.
- Cần mã khởi tạo để tạo tài khoản chủ đầu tiên.
- Thông tin nhạy cảm mã hóa AES-256-GCM, không trả về trình duyệt.
- Tiến trình chạy bằng người dùng thường (`node`), không phải root.

## Quên mật khẩu chủ hoặc quản trị

Trên máy chủ, vào thư mục cài đặt rồi chạy:

```bash
docker compose exec app node server/main.cjs reset-password
```

Lệnh in ra mật khẩu tạm. Đăng nhập bằng mật khẩu này rồi đổi ngay. Có nhiều tài khoản thì thêm tên đăng nhập ở cuối lệnh. Dữ liệu giữ nguyên.
