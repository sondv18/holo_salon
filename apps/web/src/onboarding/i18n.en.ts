// SPDX-License-Identifier: GPL-3.0-or-later
// Bản dịch tiếng Anh của module Hướng dẫn. Khóa = câu tiếng Việt gốc (như packages/shared/src/i18n/en).
// Để riêng trong module để chép sang app HOLO khác chỉ cần chép cả thư mục onboarding/
const en: Record<string, string> = {
  // Giao diện chung
  'Hướng dẫn': 'Guide',
  'Hướng dẫn màn này': 'Guide for this screen',
  'Có gì mới': "What's new",
  'Tiếp': 'Next',
  'Trước': 'Back',
  'Xong': 'Done',
  'Đóng': 'Close',
  'Bước {current}/{total}': 'Step {current}/{total}',
  'Xem': 'Start',
  'Xem lại': 'Replay',
  'Đã xem': 'Viewed',
  'Có cập nhật': 'Updated',
  'Mới': 'New',
  'Tất cả hướng dẫn': 'All guides',
  'Hướng dẫn từng bước': 'Step-by-step guides',
  'Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.':
    'Click "Start" for an on-screen walkthrough. Only screens your account can use are listed.',
  'Hiện lại hướng dẫn cho người mới': 'Show beginner guides again',
  'Đã bật lại hướng dẫn cho người mới.': 'Beginner guides are back on.',
  'Bật hướng dẫn và mẹo trên màn hình': 'Show on-screen guides and tips',
  'Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.':
    'When off, guides no longer start on their own and the ❓ button and to-do list are hidden. Saved on this device for your account.',
  'Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.': 'Guides are turned off. Turn them on to use the ❓ button and the to-do list.',
  'Hướng dẫn đã bị tắt khi đóng gói phần mềm.': 'Guides were disabled when this build was made.',
  'Hướng dẫn nhanh (văn bản)': 'Quick guide (text)',
  'Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.': 'The text guide is currently available in Vietnamese only.',
  'Không mở được hướng dẫn trên màn này.': 'Could not open the guide on this screen.',
  'Màn này chưa có hướng dẫn từng bước. Xem tất cả hướng dẫn?': 'This screen has no walkthrough yet. See all guides?',
  // Checklist
  'Việc cần làm để bắt đầu': 'Getting started',
  'Bấm một việc để được hướng dẫn từng bước.': 'Click a task for a step-by-step walkthrough.',
  '{done}/{total} việc': '{done}/{total} tasks',
  'Thu gọn': 'Collapse',
  'Mở rộng': 'Expand',
  'Ẩn': 'Hide',
  'Hiện danh sách việc cần làm': 'Show the to-do list',
  'Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.': 'To-do list hidden. Reopen it from the Guide page.',
  'Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.': 'Great! You have finished getting started.',
  'Điền thông tin quán': 'Fill in salon details',
  'Lập bảng giá dịch vụ': 'Set up your price list',
  'Thêm thợ': 'Add stylists',
  'Thêm khách hàng': 'Add a customer',
  'Nhập phiếu dịch vụ đầu tiên': 'Enter your first service ticket',
  'Xem tiền công thợ': 'View stylist pay',
  // Tour: Chào mừng
  'Chào mừng đến HOLO Salon': 'Welcome to HOLO Salon',
  'Làm quen menu, lối tắt và danh sách việc cần làm.': 'Get to know the menu, shortcuts and the to-do list.',
  'Hướng dẫn sẽ đi lần lượt qua các màn chính của quán, theo đúng một ngày làm việc: lập bảng giá, thợ vào ca theo xoay tua, khách cắt xong nhập phiếu và thu tiền, cuối ngày xem sổ quỹ và báo cáo. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.':
    'This guide walks through the main screens of the salon in the order of a working day: set up prices, stylists clock in by rotation, enter a ticket and take payment when a customer is done, then check the cash book and reports. Click "Next" to continue or "Skip" to stop; reopen and continue any time from the Guide menu.',
  'Menu chính': 'Main menu',
  'Phiếu dịch vụ (kèm bảng xoay tua), Khách hàng, Nhân viên, Thu chi, Tiền công, Cài đặt. Bạn chỉ thấy các màn mà tài khoản được phép dùng.':
    'Service tickets (with the rotation board), Customers, Staff, Cash, Pay, Settings. You only see the screens your account may use.',
  'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của quán). Bấm một việc để được hướng dẫn từng bước.':
    'Six tasks that tick themselves off as you complete them (based on your salon data). Click a task for a step-by-step walkthrough.',
  'Cần trợ giúp?': 'Need help?',
  'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.':
    'The ❓ button in the corner opens the guide from the current screen to the end, or for this screen only. The Guide page in the menu lets you replay everything or continue where you left off.',
  // Tour: Cài đặt quán
  'Cài đặt quán': 'Salon settings',
  'Thông tin in trên phiếu, quy tắc xoay tua, tài khoản nhận chuyển khoản.': 'Details printed on tickets, rotation rules, bank account for transfers.',
  'Thông tin quán': 'Salon details',
  'Tên quán, địa chỉ, số điện thoại. Các thông tin này hiện trên màn hình bảng xoay tua và in trên phiếu.': 'Salon name, address and phone number. They appear on the rotation board screen and on printed tickets.',
  'Quy tắc xoay tua': 'Rotation rules',
  'Khách chỉ định thợ có tính lượt không, hủy phiếu thì hoàn lượt, mỗi ngày xếp lại từ đầu hay giữ thứ tự hôm trước.':
    'Whether a requested stylist still uses a turn, whether cancelling a ticket restores the turn, and whether the order resets each day or keeps yesterday’s.',
  'Tài khoản nhận chuyển khoản': 'Bank account for transfers',
  'Chọn ngân hàng và số tài khoản: khi khách chuyển khoản, phiếu hiện mã VietQR đúng số tiền.': 'Choose the bank and account number: when a customer pays by transfer, the ticket shows a VietQR code for the exact amount.',
  'Lưu cài đặt': 'Save settings',
  'Bấm "Lưu thay đổi" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.': 'Click "Save changes" after editing. This task is ticked off once a phone number or address is filled in.',
  // Tour: Dịch vụ & giá
  'Dịch vụ và bảng giá': 'Services and prices',
  'Dịch vụ & giá': 'Services & prices',
  'Bảng giá theo nhóm, hoa hồng cho thợ, tắt dịch vụ không còn làm.': 'Price list by group, stylist commission, turning off services you no longer offer.',
  'Tab Dịch vụ & giá': 'Services & prices tab',
  'Bấm tab "Dịch vụ & giá" để lập bảng giá: cắt, gội, uốn, nhuộm, hấp dầu, làm móng…': 'Click the "Services & prices" tab to build your price list: cut, wash, perm, colour, conditioning, nails…',
  'Thêm dịch vụ': 'Add a service',
  'Mỗi dịch vụ có nhóm, giá và hoa hồng cho thợ. Dịch vụ hiện thành nút bấm trên phiếu, xếp theo nhóm.': 'Each service has a group, a price and a stylist commission. Services appear as buttons on the ticket, grouped.',
  'Bảng giá': 'Price list',
  'Số nhỏ bên phải tên là hoa hồng. Công tắc bên phải tắt dịch vụ không còn làm, phiếu cũ vẫn giữ.': 'The small number next to the name is the commission. The switch on the right turns off a service you no longer offer; old tickets are kept.',
  // Tour: Nhân viên
  'Nhân viên và thợ': 'Staff and stylists',
  'Nhân viên': 'Staff',
  'Thêm thợ, lương cứng, tài khoản đăng nhập theo vai trò.': 'Add stylists, base salary, sign-in accounts by role.',
  'Thêm nhân viên': 'Add staff',
  'Thêm thợ để họ có tên trên bảng xoay tua và được tính tiền công. Chỉ tạo tài khoản đăng nhập khi người đó cần dùng phần mềm: quản lý, thu ngân, thợ.':
    'Add stylists so they appear on the rotation board and earn pay. Only create a sign-in account when the person needs to use the software: manager, cashier, stylist.',
  'Danh sách nhân viên': 'Staff list',
  'Người nghỉ việc thì bỏ chọn Đang làm, lịch sử phiếu và tiền công vẫn giữ.': 'When someone leaves, untick Active; their ticket and pay history is kept.',
  // Tour: Xoay tua
  'Xoay tua thợ': 'Stylist rotation',
  'Xoay tua': 'Rotation',
  'Thợ vào ca, nghỉ tạm, ra ca; ai đến lượt nhận khách; màn hình TV.': 'Clock in, take a break, clock out; who takes the next customer; TV screen.',
  'Bảng xoay tua': 'Rotation board',
  'Người đứng đầu là người đến lượt nhận khách. Lưu phiếu xong, thợ của phiếu tự xuống cuối bảng, mọi màn hình cập nhật ngay.':
    'The person at the top takes the next customer. Once a ticket is saved, its stylist moves to the bottom and every screen updates at once.',
  'Đang trong ca': 'On shift',
  'Thợ đến quán bấm Vào ca, ai vào trước đứng trước. Nghỉ tạm thì ẩn khỏi bảng, quay lại giữ nguyên chỗ; ra ca khi về.':
    'Stylists click Clock in when they arrive; first in stands first. A break hides them from the board and they keep their place; clock out when leaving.',
  'Màn hình TV': 'TV screen',
  'Mở trên TV hoặc máy tính bảng ở quầy: cả quán cùng thấy ai đến lượt. Người có quyền chỉnh được thứ tự và xem lịch sử xoay tua.':
    'Open it on a TV or a tablet at the counter so everyone sees whose turn it is. Authorised users can reorder and view the rotation history.',
  // Tour: Khách hàng
  'Khách hàng': 'Customers',
  'Khách quen, số lần đến, tổng chi tiêu, lần đến gần nhất.': 'Regulars, number of visits, total spend, last visit.',
  'Thêm khách': 'Add customer',
  'Không bắt buộc trên phiếu. Lưu tên và số điện thoại để biết khách quen; cũng có thể thêm ngay lúc nhập phiếu.': 'Optional on tickets. Save the name and phone number to recognise regulars; you can also add them while entering a ticket.',
  'Tìm khách': 'Find a customer',
  'Gõ vài số điện thoại hoặc tên để tìm.': 'Type a few digits of the phone number or the name.',
  'Danh sách khách': 'Customer list',
  'Số lần đến, tổng chi tiêu và lần gần nhất. Bấm một khách để xem lịch sử phiếu và ghi chú.': 'Visits, total spend and last visit. Click a customer to see their ticket history and notes.',
  // Tour: Phiếu dịch vụ
  'Phiếu dịch vụ': 'Service tickets',
  'Cắt xong nhập phiếu: chọn thợ, dịch vụ, khách.': 'Enter the ticket once the service is done: stylist, services, customer.',
  'Phiếu trong ngày': "Today's tickets",
  'Số phiếu, doanh thu theo từng cách thanh toán và danh sách phiếu của ngày đang chọn. Bấm một phiếu để xem, in lại, sửa hoặc hủy (theo quyền).':
    'Ticket count, revenue by payment method and the ticket list for the selected day. Click a ticket to view, reprint, edit or cancel it (by permission).',
  'Phiếu mới': 'New ticket',
  'Khách cắt xong mới nhập phiếu. Bấm "Phiếu mới" để mở phiếu, hướng dẫn sẽ chỉ tiếp từng phần.': 'Enter the ticket only after the service. Click "New ticket" to open one and the guide will walk through each part.',
  '1. Thợ làm chính': '1. Main stylist',
  'Bấm người vừa làm; số nhỏ là thứ tự trên bảng xoay tua. Đánh dấu "Khách chỉ định" nếu khách gọi đúng thợ này.': 'Click who did the work; the small number is their place on the rotation board. Tick "Customer requested" if the customer asked for this stylist.',
  '2. Dịch vụ': '2. Services',
  'Bấm vào dịch vụ để thêm vào phiếu, bấm lần nữa để tăng số lượng. Quán nhiều dịch vụ có ô tìm và nhóm Hay dùng.': 'Click a service to add it, click again to increase the quantity. Salons with many services get a search box and a Popular group.',
  'Khách và các dòng của phiếu': 'Customer and ticket lines',
  'Gắn khách (không bắt buộc), sửa giá, giảm giá nếu có quyền, chọn thợ phụ cho từng dòng, ghi tip cho thợ.': 'Attach a customer (optional), change prices or give a discount if allowed, pick an assistant stylist per line, record tips.',
  // Tour: Thanh toán
  'Thu tiền và lưu phiếu': 'Payment and saving',
  'Thanh toán': 'Payment',
  'Tiền mặt, chuyển khoản VietQR, thẻ; lưu phiếu là thợ tự xuống cuối bảng.': 'Cash, VietQR transfer, card; saving moves the stylist to the bottom of the board.',
  '3. Thu tiền': '3. Payment',
  'Chọn cách khách trả: tiền mặt, chuyển khoản (hiện mã VietQR đúng số tiền) hoặc thẻ; khách trả nhiều cách thì chia ra.': 'Choose how the customer pays: cash, transfer (shows a VietQR code for the exact amount) or card; split it if they pay several ways.',
  'Lưu phiếu': 'Save ticket',
  'Lưu là xong: thợ làm chính tự xuống cuối bảng xoay tua, tiền mặt vào sổ quỹ, hoa hồng tính sẵn cho thợ. Nếu bật tự in, phiếu in ra ngay.':
    'Saving is all it takes: the main stylist moves to the bottom of the rotation, cash goes into the cash book and commission is calculated. With auto-print on, the ticket prints right away.',
  'Sau khi lưu': 'After saving',
  'Phiếu hiện trong danh sách trong ngày. Bấm phiếu để in lại; người có quyền sửa hoặc hủy phiếu (ghi lý do), hủy phiếu có thể hoàn lượt cho thợ.':
    "The ticket shows in today's list. Click it to reprint; authorised users can edit or cancel it (with a reason), and cancelling can restore the stylist's turn.",
  // Tour: Thu chi
  'Thu chi và kiểm két': 'Cash and till count',
  'Thu chi': 'Cash',
  'Sổ quỹ tiền mặt, phiếu thu chi khác, kiểm két cuối ngày.': 'Cash book, other income and expenses, end-of-day till count.',
  'Sổ quỹ tiền mặt': 'Cash book',
  'Tiền mặt của phiếu tự vào sổ quỹ. Tồn đầu, thu, chi và tồn cuối của từng ngày.': 'Cash from tickets goes into the cash book automatically. Opening balance, income, expenses and closing balance for each day.',
  'Phiếu thu, phiếu chi': 'Income and expense slips',
  'Ghi các khoản khác: mua thuốc nhuộm, dầu gội, tiền điện nước, ứng lương bằng tiền mặt.': 'Record other items: hair dye, shampoo, utilities, cash salary advances.',
  'Kiểm két': 'Till count',
  'Cuối ngày đếm tiền thật trong két, phần mềm báo thừa hoặc thiếu so với sổ.': 'At the end of the day count the cash in the till; the software shows any surplus or shortfall against the book.',
  // Tour: Báo cáo
  'Báo cáo': 'Reports',
  'Doanh thu, số phiếu, theo thợ, dịch vụ bán chạy, lãi lỗ, xuất Excel.': 'Revenue, ticket count, by stylist, best-selling services, profit and loss, Excel export.',
  'Chọn khoảng ngày': 'Choose a date range',
  'Báo cáo nằm ở màn Tổng quan: chọn hôm nay, tuần này, tháng này, tháng trước hoặc khoảng tùy ý.': 'Reports live on the Overview screen: choose today, this week, this month, last month or a custom range.',
  'Số liệu tổng': 'Totals',
  'Doanh thu, số phiếu, trung bình mỗi phiếu, lãi lỗ. Bên dưới là doanh thu theo ngày, theo thợ (lượt xoay tua, khách chỉ định), dịch vụ bán chạy, theo cách thanh toán.':
    'Revenue, ticket count, average per ticket, profit and loss. Below: revenue by day, by stylist (rotation turns, requested customers), best-selling services and by payment method.',
  'In và xuất Excel': 'Print and export to Excel',
  'In báo cáo hoặc tải về máy để gửi kế toán, lưu trữ.': 'Print the report or download it for your accountant or records.',
  // Tour: Tiền công
  'Tiền công thợ': 'Stylist pay',
  'Tiền công': 'Pay',
  'Hoa hồng theo phiếu, tip, lương cứng, thưởng, phạt, tạm ứng, chốt kỳ.': 'Commission per ticket, tips, base salary, bonuses, penalties, advances, closing a period.',
  'Chọn kỳ': 'Choose a period',
  'Chọn tháng hoặc khoảng ngày cần xem tiền công.': 'Choose the month or date range to view pay for.',
  'Tiền công từng người': 'Pay per person',
  'Còn nhận = hoa hồng + tip + thưởng + lương cứng − phạt − tạm ứng. Hoa hồng tính sẵn trên từng phiếu lúc lưu. Thợ chỉ thấy tiền công của mình.':
    'Net pay = commission + tips + bonuses + base salary − penalties − advances. Commission is calculated on each ticket when it is saved. Stylists only see their own pay.',
  // Tour: Giao diện
  'Giao diện và ngôn ngữ': 'Appearance and language',
  'Tiếng Việt / English, chế độ tối, màu chủ đạo, menu ngang hoặc dọc.': 'Vietnamese / English, dark mode, accent color, horizontal or vertical menu.',
  'Ngôn ngữ': 'Language',
  'Đổi giữa tiếng Việt và English. Lưu riêng trên máy này.': 'Switch between Vietnamese and English. Saved on this device only.',
  'Giao diện': 'Appearance',
  'Tab "Giao diện & ngôn ngữ": chế độ sáng / tối, màu chủ đạo, màu nền menu, menu ngang hoặc dọc, bật tắt hướng dẫn.':
    'The "Appearance & language" tab: light / dark mode, accent color, menu background, horizontal or vertical menu, turning the guide on or off.',
  'Tùy chỉnh giao diện': 'Customize appearance',
  'Đổi xong áp dụng ngay, lưu riêng trên từng máy.': 'Changes apply immediately and are saved per device.',
  // Hành trình
  'Hướng dẫn đầy đủ': 'Complete walkthrough',
  'Đi lần lượt qua các màn chính, từ cài đặt quán, bảng giá, thợ và xoay tua tới nhập phiếu, thu tiền và xem báo cáo.':
    'Goes through the main screens in order, from salon settings, prices, stylists and rotation to entering tickets, taking payment and reports.',
  'Tổng quan': 'Overview',
  'Tiếp: {screen} →': 'Next: {screen} →',
  'Màn {screen}/{screens} · Bước {current}/{total}': 'Screen {screen}/{screens} · Step {current}/{total}',
  'Bỏ qua': 'Skip',
  'Dừng hướng dẫn': 'Stop the guide',
  'Xem toàn bộ từ đầu': 'Start from the beginning',
  'Tiếp tục từ chỗ dừng': 'Continue where you left off',
  'Đang dừng ở: {screen}': 'Stopped at: {screen}',
  'Từ màn này đến hết': 'From this screen to the end',
  'Chỉ màn này': 'This screen only',
  'Hướng dẫn theo từng màn': 'Guides by screen',
  'Xem lại một màn riêng lẻ.': 'Replay a single screen.',
  'Chạy liền mạch qua {n} màn; màn tài khoản của bạn không dùng sẽ tự bỏ qua.': 'Runs through {n} screens in one go; screens your account cannot use are skipped.',
};

export default en;
