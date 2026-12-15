# 01 · Mô tả sản phẩm — HOLO Salon

> Phần mềm quản lý quán cắt tóc, salon tóc nam và nữ: **xoay tua thợ**, ghi phiếu dịch vụ, thu tiền, tính tiền công, thu chi và báo cáo. Miễn phí, mã nguồn mở (GPL-3.0), cùng khuôn với HOLO POS và HOLO Content.

## 1. Vấn đề

Quán tóc nhận **khách vãng lai** là chính: khách đến, ngồi chờ, thợ nào đến lượt thì cắt. Không đặt lịch trước. Hiện nay việc này thường làm bằng sổ, bảng trắng hoặc nhớ miệng:

- **Tranh lượt giữa các thợ.** Không ai nhớ chính xác ai cắt trước, ai cắt sau, nhất là khi đông khách hay đổi ca.
- **Khách quen chỉ định thợ** làm lệch lượt, dễ bị cho là thiên vị nếu không có quy tắc rõ ràng.
- **Tính tiền công cuối tháng mất thời gian và hay sai:** cộng tay từng lượt cắt, hoa hồng từng dịch vụ, tiền tip, thưởng, tạm ứng.
- **Không biết lãi lỗ:** doanh thu ghi sổ, chi phí (mặt bằng, điện, dầu gội) ghi chỗ khác.
- Phần mềm quán tóc hiện có thường xoay quanh **đặt lịch online**, thứ mà quán vãng lai không dùng, và bắt thao tác nhiều bước trong lúc đang bận.

## 2. Giải pháp: chỉ ghi khi đã cắt xong

Trong quán, việc ai cắt cho ai vẫn diễn ra trực tiếp, nhìn vào **bảng xoay tua**. Phần mềm **không** theo dõi khách đang chờ hay thợ đang cắt. Nó chỉ làm một việc lúc khách cắt xong:

```
Cắt xong → chọn thợ → chọn dịch vụ → thu tiền → Lưu phiếu → bảng xoay tua tự cập nhật
```

1. **Bảng xoay tua** luôn hiện thứ tự thợ đến lượt. Có màn hình riêng chữ to để đặt trên TV hoặc máy tính bảng ở quầy, cho cả thợ và khách cùng xem.
2. **Phiếu dịch vụ nhập trong vài giây:** chạm tên thợ, chạm dịch vụ, chọn cách trả tiền, Lưu. Thợ vừa phục vụ tự chuyển xuống cuối bảng.
3. **Khách chỉ định thợ** có quy tắc rõ ràng, chủ quán chọn một lần trong Cài đặt: tính hay không tính là một lượt.
4. **Quản lý chỉnh lượt bằng tay** khi cần, bắt buộc ghi lý do, lưu lịch sử để không ai tranh cãi.
5. **Tiền công tự tính:** hoa hồng theo dịch vụ, tiền tip, thưởng, phạt, tạm ứng, lương cứng nếu có.
6. **Thu chi và báo cáo:** doanh thu theo ngày, tuần, tháng, theo thợ; số lượt xoay tua và lượt chỉ định; lãi lỗ đơn giản.

## 3. Hai cách chạy (giống HOLO POS)

| | Chạy trên máy (local) | Chạy trên VPS (server) |
|---|---|---|
| Dành cho | Quán một chi nhánh, một máy ở quầy | Chủ quán muốn xem từ xa, nhiều chi nhánh (giai đoạn sau) |
| Cài đặt | Bộ cài Windows `Setup.exe` hoặc bản portable | Docker một lệnh, gắn tên miền, HTTPS tự động |
| Internet | **Không cần.** Điện thoại, máy tính bảng trong quán vào qua Wi-Fi (mạng LAN) | Bắt buộc |
| Dữ liệu | Một file SQLite trên máy, tự sao lưu | Một file SQLite trên VPS, tự sao lưu |

Cùng một mã nguồn cho cả hai cách chạy.

## 4. Người dùng

| Vai trò | Làm gì |
|---|---|
| **Chủ quán** | Mọi quyền: cài đặt, bảng giá, hoa hồng, tiền công, báo cáo, sửa hoặc hủy phiếu |
| **Quản lý** | Điều hành ca: vào ca, nghỉ, chỉnh lượt, sửa hoặc hủy phiếu, thu chi, xem báo cáo |
| **Thu ngân / lễ tân** | Nhập phiếu, thu tiền, in phiếu, thêm khách hàng |
| **Thợ** | Xem bảng xoay tua, xem số lượt và tiền công của chính mình. Có thể được cho phép tự nhập phiếu |

Thợ không bắt buộc có tài khoản đăng nhập: quán nhỏ chỉ cần một tài khoản ở quầy.

## 5. Điểm khác biệt

- **Xoay tua là chức năng chính**, không phải phần phụ của phần mềm đặt lịch.
- **Không bắt thao tác lúc đang làm:** không bấm bắt đầu cắt, kết thúc cắt, không quản lý hàng chờ.
- **Minh bạch lượt:** mỗi lần đổi thứ tự đều có lịch sử ai làm, lúc nào, vì sao.
- **Chạy không cần mạng**, dữ liệu nằm trong máy của quán.
- Tiếng Việt và tiếng Anh, giao diện sáng hoặc tối, đổi màu theo ý quán.

## 6. Ngoài phạm vi (ít nhất ở bản 1.0)

- Đặt lịch online, hàng chờ điện tử, gọi số.
- Điều phối khách theo thời gian thực, nút bắt đầu hoặc kết thúc cắt, trạng thái thợ đang cắt.
- Bán hàng hóa có quản lý tồn kho (sáp, dầu gội). Bản 1.0 chỉ ghi được như một dòng dịch vụ có giá. Cần kho thì dùng HOLO POS.
- Thẻ thành viên, gói trả trước, tích điểm, nhắc khách quay lại: để giai đoạn sau.
- Hóa đơn điện tử theo quy định thuế. Phiếu in ra là phiếu thu nội bộ.
- Nhiều chi nhánh trên một hệ thống: để giai đoạn sau, chỉ có ở bản VPS.
