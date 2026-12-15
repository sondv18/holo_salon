# 02 · Đặc tả nghiệp vụ và kỹ thuật — HOLO Salon

Tài liệu này chuẩn hóa nghiệp vụ quán tóc vãng lai (walk-in) theo cơ chế **ghi nhận sau khi cắt xong**. Mỗi quy tắc có mã (`XT-..` xoay tua, `PH-..` phiếu, `TC-..` tiền công) để viết test và đối chiếu khi sửa lỗi.

## 1. Quy trình nghiệp vụ

```
Khách đến quán
  → Nhìn bảng xoay tua: thợ đứng đầu (đang có mặt) nhận khách.
    Khách chỉ định thợ thì chờ thợ đó.                     (làm trực tiếp, không thao tác phần mềm)
  → Thợ cắt                                                (không thao tác phần mềm)
  → Cắt xong: nhập phiếu dịch vụ (thợ, dịch vụ, tiền, có chỉ định không)
  → Lưu phiếu: ghi doanh thu, tiền công, lịch sử khách; bảng xoay tua tự cập nhật trên mọi màn hình
```

**Bảng xoay tua phản ánh các lượt đã ghi nhận**, không phải trạng thái thực tế từng giây. Khi nhiều thợ cắt cùng lúc, thợ đang cắt chưa nhập phiếu vẫn đứng ở vị trí cũ. Quán thống nhất: thợ đầu bảng đang bận thì xét người kế tiếp (người có mặt và rảnh), và **nhập phiếu ngay khi cắt xong**. Quản lý có thể chỉnh lượt bằng tay (XT-08).

## 2. Cơ chế xoay tua

### 2.1. Mô hình dữ liệu

Mỗi thợ có một số thứ tự lượt `turn_seq` (số nguyên, chỉ tăng, không trùng giữa các thợ). **Bảng xoay tua = các thợ đang trong ca và không nghỉ tạm, sắp xếp `turn_seq` tăng dần.** Người có `turn_seq` nhỏ nhất đứng đầu, là người đến lượt.

"Chuyển xuống cuối" nghĩa là gán `turn_seq = MAX(turn_seq của mọi thợ) + 1`. Vì số chỉ tăng và không bao giờ dùng lại, việc hoàn lượt (khôi phục số cũ) luôn đưa thợ về đúng chỗ tương đối với những người khác.

Trạng thái của thợ trong ngày:

| Trạng thái | Hiện trên bảng | Ý nghĩa |
|---|---|---|
| Ngoài ca | Không | Chưa vào ca hoặc đã ra ca |
| Trong ca | Có | Đang làm, được tính lượt |
| Nghỉ tạm | Không (hiện mờ ở mục Đang nghỉ) | Ăn trưa, ra ngoài. **Giữ nguyên `turn_seq`** |

### 2.2. Quy tắc

| Mã | Tình huống | Xử lý |
|---|---|---|
| XT-01 | Lưu phiếu, khách **không** chỉ định thợ | Thợ chính của phiếu chuyển xuống cuối |
| XT-02 | Lưu phiếu, khách **có** chỉ định thợ | Theo cấu hình *Khách chỉ định có tính lượt*: **Có** (mặc định) thì chuyển xuống cuối như XT-01; **Không** thì giữ nguyên vị trí |
| XT-03 | Một phiếu có nhiều dịch vụ, hoặc nhiều thợ cùng làm (thợ phụ gội, sấy) | Chỉ **thợ chính** được tính lượt, và chỉ một lần cho mỗi phiếu. Thợ phụ vẫn nhận hoa hồng phần mình làm |
| XT-04 | Thợ vào ca | Thêm vào **cuối** bảng (`turn_seq = MAX + 1`) |
| XT-05 | Thợ nghỉ tạm | Ẩn khỏi bảng, giữ `turn_seq` |
| XT-06 | Thợ quay lại sau nghỉ tạm | Hiện lại ở **vị trí cũ** |
| XT-07 | Thợ ra ca | Ẩn khỏi bảng. Vào ca lại trong ngày thì theo XT-04 (xuống cuối) |
| XT-08 | Quản lý chỉnh thứ tự (kéo thả, hoặc đưa một thợ lên đầu, xuống cuối) | **Bắt buộc nhập lý do.** Đánh số lại các thợ bằng số mới lớn hơn MAX để không dùng lại số cũ. Ghi lịch sử |
| XT-09 | Hủy phiếu | Nếu phiếu đó đã chuyển thợ xuống cuối **và** từ đó đến nay thợ chưa có thay đổi lượt nào khác, khôi phục `turn_seq` cũ (thợ trở về chỗ cũ). Ngược lại giữ nguyên và báo cho quản lý chỉnh tay. Tắt được bằng cấu hình *Hủy phiếu thì hoàn lượt* |
| XT-10 | Sửa phiếu đổi thợ chính, hoặc đổi có/không chỉ định | Xử lý như hủy lượt cũ (XT-09) rồi tính lượt mới cho phiếu (XT-01, XT-02) tại thời điểm sửa |
| XT-11 | Sửa phiếu chỉ đổi dịch vụ, giá, tiền | Không ảnh hưởng xoay tua |
| XT-12 | Mọi thay đổi `turn_seq` hoặc trạng thái ca | Ghi một dòng `rotation_logs`: thợ, loại, số cũ, số mới, phiếu liên quan, người làm, lý do, thời điểm |
| XT-13 | Hai máy lưu phiếu cùng lúc | Ghi trong một giao dịch SQLite (`BEGIN IMMEDIATE`), lần lượt từng phiếu nên không bao giờ hai thợ có cùng số |
| XT-14 | Sang ngày mới | **Giữ nguyên thứ tự** từ hôm trước (thợ cuối hôm qua vẫn ở cuối). Tùy chọn cấu hình: mỗi sáng xếp lại theo thứ tự vào ca |

> **Quyết định đã chốt mặc định:** khách chỉ định **có** tính lượt (cân bằng số khách giữa các thợ). Quán muốn khuyến khích thợ giữ khách quen thì tắt trong Cài đặt. Đổi cấu hình chỉ áp dụng cho các phiếu lưu sau đó.

### 2.3. Ví dụ

Quán có An, Bình, Cường, Dũng, thứ tự `1 An · 2 Bình · 3 Cường · 4 Dũng`.

1. An cắt xong khách vãng lai, lưu phiếu → `Bình · Cường · Dũng · An`.
2. Khách quen chỉ định Dũng, cấu hình *có tính lượt* → `Bình · Cường · An · Dũng`.
3. Bình nghỉ ăn trưa → bảng hiện `Cường · An · Dũng`. Bình quay lại → `Bình · Cường · An · Dũng`.
4. Phiếu ở bước 2 nhập nhầm, hủy (Dũng chưa có lượt nào sau đó) → `Bình · Cường · Dũng · An`.

## 3. Phiếu dịch vụ

| Mã | Quy tắc |
|---|---|
| PH-01 | Chỉ tạo phiếu khi đã làm xong dịch vụ. Không có phiếu nháp, không có trạng thái đang cắt |
| PH-02 | Phiếu gồm: thợ chính (bắt buộc), khách chỉ định (có/không), các dòng dịch vụ (dịch vụ, giá, số lượng, thợ làm, mặc định là thợ chính), giảm giá, tiền tip (theo từng thợ), thanh toán, khách hàng (không bắt buộc), ghi chú |
| PH-03 | Giá mặc định lấy từ bảng giá, **sửa được giá trên phiếu** nếu có quyền. Lưu bản sao tên và giá lúc bán; đổi bảng giá sau đó không làm đổi phiếu cũ |
| PH-04 | Thanh toán: tiền mặt, chuyển khoản (hiện mã VietQR theo tài khoản quán, tạo ngay trên máy, không cần mạng), thẻ. Được chia nhiều cách trả. Tổng trả phải bằng tổng phiếu cộng tip |
| PH-05 | Giảm giá theo số tiền hoặc phần trăm, cần quyền *Giảm giá*. Hoa hồng tính trên giá sau giảm, chia theo tỷ lệ các dòng |
| PH-06 | Mã phiếu tăng theo ngày: `HD-yyMMdd-001` |
| PH-07 | Chống lưu trùng khi bấm hai lần: mỗi lần mở form có một mã ngẫu nhiên, máy chủ bỏ qua lần gửi thứ hai cùng mã |
| PH-08 | Sửa, hủy phiếu: cần quyền *Sửa phiếu* (mặc định Chủ quán, Quản lý), bắt buộc lý do, lưu bản trước và sau vào nhật ký. Phiếu hủy vẫn còn trong danh sách, gạch ngang, không tính doanh thu |
| PH-09 | In phiếu khổ K80 hoặc K58 (tùy chọn tự in sau khi lưu) |
| PH-10 | Màn nhập phiếu tối ưu cho chạm: nút tên thợ và dịch vụ lớn, dịch vụ hay dùng xếp đầu. Mục tiêu **dưới 10 giây và không quá 5 lần chạm** cho phiếu một dịch vụ trả tiền mặt. Gợi ý thợ đang đứng đầu bảng nhưng **không tự chọn sẵn**, tránh ghi nhầm người |

## 4. Tiền công thợ

| Mã | Quy tắc |
|---|---|
| TC-01 | Mỗi dịch vụ có hoa hồng: phần trăm giá, hoặc số tiền cố định. Có thể đặt mức riêng cho từng thợ (ghi đè mức chung) |
| TC-02 | Hoa hồng tính và **lưu cố định trên từng dòng phiếu** lúc lưu. Đổi mức hoa hồng sau đó không làm đổi tiền công cũ |
| TC-03 | Tiền tip: 100% cho thợ được tip, không tính vào doanh thu quán (tùy cấu hình) |
| TC-04 | Khoản điều chỉnh theo kỳ: thưởng, phạt, tạm ứng, lương cứng tháng. Mỗi khoản có ngày, số tiền, ghi chú, người nhập |
| TC-05 | Bảng tiền công theo kỳ (ngày, tuần, tháng hoặc tự chọn): số lượt xoay tua, số lượt chỉ định, doanh thu do thợ làm, hoa hồng, tip, thưởng, phạt, tạm ứng, lương cứng, **còn nhận**. Xuất Excel, in |
| TC-06 | Chốt kỳ lương: sau khi chốt, phiếu trong kỳ không sửa được nữa (trừ chủ quán mở chốt, có ghi nhật ký) |

## 5. Các phân hệ

| Phân hệ | Chức năng |
|---|---|
| Bảng xoay tua | Thứ tự hiện tại, vào ca, nghỉ tạm, ra ca, chỉnh lượt có lý do, lịch sử xoay tua theo ngày. Màn hình riêng `/board` cho TV hoặc máy tính bảng: toàn màn hình, chữ to, chỉ xem, tự cập nhật, không cần đăng nhập lại khi để cố định |
| Phiếu dịch vụ | Nhập, danh sách theo ngày, tìm, sửa, hủy, in |
| Dịch vụ và bảng giá | Nhóm dịch vụ, giá, thời lượng tham khảo, hoa hồng, bật/tắt, sắp xếp |
| Thợ và nhân viên | Hồ sơ thợ (tên, ảnh, số điện thoại, ngày vào làm), tài khoản đăng nhập nếu có, mức hoa hồng riêng, ca làm |
| Khách hàng | Không bắt buộc. Tên, số điện thoại, ghi chú (kiểu tóc ưa thích, thợ quen), lịch sử phiếu, lần đến gần nhất, tổng chi tiêu |
| Thu chi | Phiếu thu, phiếu chi theo nhóm (mặt bằng, điện nước, vật tư, lương…), sổ quỹ tiền mặt theo ngày, kiểm két cuối ngày |
| Báo cáo | Theo ngày, tuần, tháng: doanh thu, số phiếu, theo thợ (lượt xoay tua, lượt chỉ định, doanh thu, tiền công), dịch vụ bán chạy, theo cách thanh toán, thu chi và lãi lỗ đơn giản |
| Cài đặt | Thông tin quán, tài khoản ngân hàng (VietQR), mẫu in, chính sách xoay tua (XT-02, XT-09, XT-14), quyền, giao diện, ngôn ngữ, sao lưu |

## 6. Phân quyền

| Quyền | Chủ quán | Quản lý | Thu ngân | Thợ |
|---|---|---|---|---|
| Xem bảng xoay tua | ✓ | ✓ | ✓ | ✓ |
| Nhập phiếu | ✓ | ✓ | ✓ | tùy cấu hình |
| Sửa giá, giảm giá trên phiếu | ✓ | ✓ | tùy cấu hình | |
| Sửa, hủy phiếu | ✓ | ✓ | | |
| Vào ca, nghỉ, ra ca cho thợ khác | ✓ | ✓ | ✓ | chính mình |
| Chỉnh thứ tự xoay tua | ✓ | ✓ | | |
| Thu chi | ✓ | ✓ | tùy cấu hình | |
| Xem tiền công | tất cả | tất cả | | của mình |
| Bảng giá, hoa hồng, cài đặt, chốt lương | ✓ | | | |

## 7. Dữ liệu

Kiến trúc theo khuôn HOLO (xem `KHUON-DU-AN.md` của HOLO Content): Fastify + `node:sqlite`, không dùng Laravel hay MySQL. Tiền lưu số nguyên đồng. Thời gian lưu UTC, hiển thị theo múi giờ quán trong Cài đặt; "ngày" của phiếu tính theo múi giờ quán.

| Bảng | Nội dung chính |
|---|---|
| `users` | Tài khoản đăng nhập, vai trò |
| `staff` | Thợ và nhân viên: tên, ảnh, `user_id` (không bắt buộc), là thợ hay không, đang làm hay đã nghỉ việc |
| `staff_rotation` | Một dòng mỗi thợ: `turn_seq`, `shift_state` (off, on, break), thời điểm đổi gần nhất |
| `shifts` | Ca làm: thợ, giờ vào, giờ ra, tổng phút nghỉ tạm (để chấm công sau này) |
| `rotation_logs` | Lịch sử xoay tua: thợ, loại (`turn`, `turn_undo`, `check_in`, `break`, `resume`, `check_out`, `manual`, `day_reset`), `seq_before`, `seq_after`, `ticket_id`, người làm, lý do, thời điểm |
| `services`, `service_groups` | Dịch vụ, giá, hoa hồng mặc định (`kind`: phần trăm hoặc cố định, `value`), thứ tự, bật/tắt |
| `staff_service_rates` | Hoa hồng riêng theo thợ và dịch vụ |
| `customers` | Khách hàng |
| `tickets` | Phiếu: mã, ngày, khách, thợ chính, `designated`, `counted_turn` (phiếu này có làm đổi lượt không), tạm tính, giảm giá, tổng, tổng tip, trạng thái (`done`, `cancelled`), người tạo, mã chống trùng, lý do hủy |
| `ticket_lines` | Dòng dịch vụ: tên và giá lúc bán, số lượng, thợ làm, giảm giá phân bổ, hoa hồng |
| `ticket_tips` | Tip theo thợ |
| `payments` | Thanh toán: phiếu, cách trả, số tiền |
| `cash_entries` | Thu chi ngoài phiếu: loại, nhóm, số tiền, cách trả, ghi chú |
| `payroll_items` | Thưởng, phạt, tạm ứng, lương cứng theo thợ và ngày |
| `payroll_periods` | Kỳ lương đã chốt |
| `settings`, `audit_log` | Cấu hình, nhật ký thao tác (theo khuôn) |

## 8. Cập nhật tức thời giữa các máy

Bảng xoay tua phải đúng trên mọi màn hình ngay sau khi lưu phiếu (máy quầy, TV, điện thoại thợ qua Wi-Fi):

- Máy chủ phát sự kiện `rotation.changed` và `ticket.saved` qua **SSE** (`/api/v1/events`). Trình duyệt nhận thì tải lại bảng.
- Mất kết nối thì tự nối lại, và vẫn tải lại bảng mỗi 30 giây để chắc chắn.
- Màn `/board` hiện giờ cập nhật gần nhất và báo đỏ khi mất kết nối máy chủ.

## 9. Kiểm thử bắt buộc

- Mỗi quy tắc XT-01 đến XT-14 có ít nhất một test API (fastify inject), gồm cả ví dụ ở mục 2.3.
- Lưu 50 phiếu song song: không có hai thợ trùng `turn_seq`, số dòng `rotation_logs` khớp số lượt.
- Hủy, sửa phiếu xen kẽ với chỉnh tay: bảng luôn ra đúng thứ tự mong đợi.
- Tiền: tổng hoa hồng, tip, giảm giá khớp từng đồng (không lệch do làm tròn).
- i18n đủ bản dịch tiếng Anh (theo khuôn).
