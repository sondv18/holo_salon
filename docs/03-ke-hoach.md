# 03 · Kế hoạch xây dựng — HOLO Salon

Nguyên tắc:
- **Dựng từ khuôn HOLO**: sao chép HOLO Content (repo mới nhất), xóa phần nghiệp vụ nội dung, đổi tên theo mục 2 của `KHUON-DU-AN.md`. Đăng nhập, phân quyền, i18n, giao diện sáng/tối và màu, launcher Windows, bộ cài, Docker, CI, phát hành coi như có sẵn.
- **Mỗi giai đoạn kết thúc bằng một bản dùng được.**
- Quy tắc nghiệp vụ lấy theo mã trong `02-dac-ta.md`; test đặt tên theo mã (ví dụ `XT-09 hoàn lượt khi hủy phiếu`).

## Tên

| | Giá trị |
|---|---|
| Tên hiển thị | HOLO Salon |
| Tên kỹ thuật (exe, thư mục dữ liệu, registry, mutex) | `SalonHoloAI` |
| Repo | GitHub `sondv18/holo_salon` (thư mục trên máy `D:/ai_code/salon_holoai`) |
| Thư mục dữ liệu Windows | `%LOCALAPPDATA%\SalonHoloAI\data` |
| Tiền tố biến môi trường | `SL_` (ví dụ `SL_DATA_DIR`, `SL_PORT`, `SL_MODE`) |
| Cổng mặc định | 47950 |

## Giai đoạn 0 — Dựng khung (≈ 2–3 ngày)

- Sao chép khung, đổi tên, bỏ bảng và màn hình của HOLO Content (công ty, dự án, bài viết, AI).
- Menu: Tổng quan, Xoay tua, Phiếu, Khách hàng, Thu chi, Tiền công, Báo cáo, Cài đặt.
- Vai trò Chủ quán, Quản lý, Thu ngân, Thợ và bảng quyền mục 6.

**Xong khi:** typecheck, lint, test, build qua; chạy được bằng exe và Docker; đăng nhập được.

## Giai đoạn 1 — Xoay tua và phiếu → bản 0.1

1. Dịch vụ, nhóm dịch vụ, bảng giá; thợ và nhân viên.
2. Bảng xoay tua: vào ca, nghỉ tạm, ra ca, chỉnh tay có lý do, lịch sử (XT-04 đến XT-08, XT-12, XT-14).
3. Phiếu dịch vụ: màn nhập bằng chạm, thanh toán tiền mặt, chuyển khoản (VietQR), thẻ; lưu phiếu tự xoay tua (XT-01 đến XT-03, XT-13, PH-01 đến PH-07, PH-10).
4. Sửa, hủy phiếu có hoàn lượt (XT-09 đến XT-11, PH-08).
5. Cập nhật tức thời qua SSE; màn `/board` cho TV.

**Xong khi:** một ngày làm việc của quán 4 thợ chạy trọn trên phần mềm: vào ca, nhập phiếu, nghỉ trưa, hủy một phiếu nhầm, ra ca; bảng xoay tua đúng ở mọi bước, trên cả máy quầy và điện thoại qua Wi-Fi.

## Giai đoạn 2 — Tiền công, thu chi, báo cáo → bản 0.2

1. Hoa hồng theo dịch vụ và theo thợ, tip, thưởng, phạt, tạm ứng, lương cứng; bảng tiền công theo kỳ, chốt kỳ (TC-01 đến TC-06).
2. Khách hàng: tìm theo số điện thoại ngay trên phiếu, lịch sử.
3. Thu chi, sổ quỹ, kiểm két cuối ngày.
4. Báo cáo ngày, tuần, tháng (dùng lại khung báo cáo của HOLO Content); xuất Excel.
5. In phiếu K80/K58 (dùng lại phần in của HOLO POS).

**Xong khi:** cuối tháng chủ quán in được bảng tiền công từng thợ khớp với phiếu, không phải cộng tay.

## Giai đoạn 3 — Hoàn thiện và phát hành → bản 1.0

- Hướng dẫn nhanh, trang hướng dẫn sử dụng, video giới thiệu (theo cách làm của HOLO POS).
- Dữ liệu mẫu để dùng thử, nút xóa dữ liệu mẫu.
- Kiểm thử trên quán thật ít nhất một tuần, sửa theo phản hồi.
- Phát hành `v1.0.0`: Setup.exe, portable.zip, Docker, `install.sh`.

## Để sau 1.0

Thẻ thành viên và gói trả trước, tích điểm, nhắc khách quay lại, chấm công theo ca, nhiều chi nhánh (bản VPS), bán sản phẩm có tồn kho (hoặc kết nối HOLO POS).
