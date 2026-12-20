// SPDX-License-Identifier: GPL-3.0-or-later
// Nội dung các tour của HOLO Salon. Chỉ là dữ liệu: câu tiếng Việt gốc (dịch ở ../i18n.en.ts) + tên data-tour.
// Thêm tour mới: viết một TourDef, thêm vào TOURS, gắn data-tour="..." vào JSX của màn tương ứng,
// thêm bản dịch tiếng Anh vào ../i18n.en.ts. onboarding.test.ts tự kiểm tra selector có trong mã nguồn.
// Quyền (perms) lấy đúng quyền của menu / nút trong app (packages/shared/src/roles.ts).
import type { ChecklistItemDef, JourneyDef, TourDef } from '../types.ts';

const welcome: TourDef = {
  id: 'welcome',
  title: 'Chào mừng đến HOLO Salon',
  screen: 'Tổng quan',
  summary: 'Làm quen menu, lối tắt và danh sách việc cần làm.',
  routes: ['/dashboard'],
  steps: [
    {
      route: '/dashboard',
      title: 'Chào mừng đến HOLO Salon',
      body: 'Hướng dẫn sẽ đi lần lượt qua các màn chính của quán, theo đúng một ngày làm việc: lập bảng giá, thợ vào ca theo xoay tua, khách cắt xong nhập phiếu và thu tiền, cuối ngày xem sổ quỹ và báo cáo. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.',
    },
    {
      target: ['nav-main', 'nav-mobile-menu'],
      title: 'Menu chính',
      body: 'Phiếu dịch vụ (kèm bảng xoay tua), Khách hàng, Nhân viên, Thu chi, Tiền công, Cài đặt. Bạn chỉ thấy các màn mà tài khoản được phép dùng.',
      side: 'right',
    },
    {
      target: 'onb-checklist',
      optional: true,
      title: 'Việc cần làm để bắt đầu',
      body: 'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu của quán). Bấm một việc để được hướng dẫn từng bước.',
      side: 'bottom',
    },
    {
      target: 'onb-help',
      title: 'Cần trợ giúp?',
      body: 'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.',
      side: 'left',
    },
  ],
};

const shop: TourDef = {
  id: 'shop',
  title: 'Cài đặt quán',
  screen: 'Cài đặt quán',
  summary: 'Thông tin in trên phiếu, quy tắc xoay tua, tài khoản nhận chuyển khoản.',
  routes: ['/settings'],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-shop',
      route: '/settings',
      title: 'Thông tin quán',
      body: 'Tên quán, địa chỉ, số điện thoại. Các thông tin này hiện trên màn hình bảng xoay tua và in trên phiếu.',
      side: 'bottom',
    },
    {
      target: 'settings-rules',
      title: 'Quy tắc xoay tua',
      body: 'Khách chỉ định thợ có tính lượt không, hủy phiếu thì hoàn lượt, mỗi ngày xếp lại từ đầu hay giữ thứ tự hôm trước.',
      side: 'top',
    },
    {
      target: 'settings-bank',
      title: 'Tài khoản nhận chuyển khoản',
      body: 'Chọn ngân hàng và số tài khoản: khi khách chuyển khoản, phiếu hiện mã VietQR đúng số tiền.',
      side: 'top',
    },
    {
      target: 'settings-save',
      title: 'Lưu cài đặt',
      body: 'Bấm "Lưu thay đổi" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.',
      side: 'bottom',
    },
  ],
};

const services: TourDef = {
  id: 'services',
  title: 'Dịch vụ và bảng giá',
  screen: 'Dịch vụ & giá',
  summary: 'Bảng giá theo nhóm, hoa hồng cho thợ, tắt dịch vụ không còn làm.',
  routes: ['/settings'],
  perms: ['catalog.manage'],
  steps: [
    {
      target: 'settings-tabs',
      route: '/settings',
      title: 'Tab Dịch vụ & giá',
      body: 'Bấm tab "Dịch vụ & giá" để lập bảng giá: cắt, gội, uốn, nhuộm, hấp dầu, làm móng…',
      side: 'bottom',
      advanceWhen: { appear: 'services-add' },
    },
    {
      target: 'services-add',
      optional: true,
      title: 'Thêm dịch vụ',
      body: 'Mỗi dịch vụ có nhóm, giá và hoa hồng cho thợ. Dịch vụ hiện thành nút bấm trên phiếu, xếp theo nhóm.',
      side: 'left',
    },
    {
      target: 'services-list',
      optional: true,
      title: 'Bảng giá',
      body: 'Số nhỏ bên phải tên là hoa hồng. Công tắc bên phải tắt dịch vụ không còn làm, phiếu cũ vẫn giữ.',
      side: 'top',
    },
  ],
};

const staff: TourDef = {
  id: 'staff',
  title: 'Nhân viên và thợ',
  screen: 'Nhân viên',
  summary: 'Thêm thợ, lương cứng, tài khoản đăng nhập theo vai trò.',
  routes: ['/staff'],
  perms: ['users.manage'],
  steps: [
    {
      target: 'staff-add',
      route: '/staff',
      title: 'Thêm nhân viên',
      body: 'Thêm thợ để họ có tên trên bảng xoay tua và được tính tiền công. Chỉ tạo tài khoản đăng nhập khi người đó cần dùng phần mềm: quản lý, thu ngân, thợ.',
      side: 'left',
    },
    {
      target: 'staff-list',
      title: 'Danh sách nhân viên',
      body: 'Người nghỉ việc thì bỏ chọn Đang làm, lịch sử phiếu và tiền công vẫn giữ.',
      side: 'top',
    },
  ],
};

const rotation: TourDef = {
  id: 'rotation',
  title: 'Xoay tua thợ',
  screen: 'Xoay tua',
  summary: 'Thợ vào ca, nghỉ tạm, ra ca; ai đến lượt nhận khách; màn hình TV.',
  routes: ['/tickets'],
  perms: ['rotation.view'],
  steps: [
    {
      target: 'rotation-panel',
      route: '/tickets',
      title: 'Bảng xoay tua',
      body: 'Người đứng đầu là người đến lượt nhận khách. Lưu phiếu xong, thợ của phiếu tự xuống cuối bảng, mọi màn hình cập nhật ngay.',
      side: 'left',
    },
    {
      target: 'rotation-queue',
      optional: true,
      title: 'Đang trong ca',
      body: 'Thợ đến quán bấm Vào ca, ai vào trước đứng trước. Nghỉ tạm thì ẩn khỏi bảng, quay lại giữ nguyên chỗ; ra ca khi về.',
      side: 'left',
    },
    {
      target: 'rotation-tv',
      title: 'Màn hình TV',
      body: 'Mở trên TV hoặc máy tính bảng ở quầy: cả quán cùng thấy ai đến lượt. Người có quyền chỉnh được thứ tự và xem lịch sử xoay tua.',
      side: 'bottom',
    },
  ],
};

const customers: TourDef = {
  id: 'customers',
  title: 'Khách hàng',
  screen: 'Khách hàng',
  summary: 'Khách quen, số lần đến, tổng chi tiêu, lần đến gần nhất.',
  routes: ['/customers'],
  perms: ['customer.manage'],
  steps: [
    {
      target: 'customers-add',
      route: '/customers',
      title: 'Thêm khách',
      body: 'Không bắt buộc trên phiếu. Lưu tên và số điện thoại để biết khách quen; cũng có thể thêm ngay lúc nhập phiếu.',
      side: 'left',
    },
    {
      target: 'customers-search',
      title: 'Tìm khách',
      body: 'Gõ vài số điện thoại hoặc tên để tìm.',
      side: 'bottom',
    },
    {
      target: 'customers-list',
      title: 'Danh sách khách',
      body: 'Số lần đến, tổng chi tiêu và lần gần nhất. Bấm một khách để xem lịch sử phiếu và ghi chú.',
      side: 'top',
    },
  ],
};

const tickets: TourDef = {
  id: 'tickets',
  title: 'Phiếu dịch vụ',
  screen: 'Phiếu dịch vụ',
  summary: 'Cắt xong nhập phiếu: chọn thợ, dịch vụ, khách.',
  routes: ['/tickets'],
  perms: ['ticket.create'],
  steps: [
    {
      target: 'tickets-list',
      route: '/tickets',
      title: 'Phiếu trong ngày',
      body: 'Số phiếu, doanh thu theo từng cách thanh toán và danh sách phiếu của ngày đang chọn. Bấm một phiếu để xem, in lại, sửa hoặc hủy (theo quyền).',
      side: 'top',
    },
    {
      target: 'tickets-new',
      title: 'Phiếu mới',
      body: 'Khách cắt xong mới nhập phiếu. Bấm "Phiếu mới" để mở phiếu, hướng dẫn sẽ chỉ tiếp từng phần.',
      side: 'bottom',
      advanceWhen: { appear: 'ticket-staff' },
    },
    {
      target: 'ticket-staff',
      optional: true,
      title: '1. Thợ làm chính',
      body: 'Bấm người vừa làm; số nhỏ là thứ tự trên bảng xoay tua. Đánh dấu "Khách chỉ định" nếu khách gọi đúng thợ này.',
      side: 'bottom',
    },
    {
      target: 'ticket-services',
      optional: true,
      title: '2. Dịch vụ',
      body: 'Bấm vào dịch vụ để thêm vào phiếu, bấm lần nữa để tăng số lượng. Quán nhiều dịch vụ có ô tìm và nhóm Hay dùng.',
      side: 'top',
    },
    {
      target: 'ticket-lines',
      optional: true,
      title: 'Khách và các dòng của phiếu',
      body: 'Gắn khách (không bắt buộc), sửa giá, giảm giá nếu có quyền, chọn thợ phụ cho từng dòng, ghi tip cho thợ.',
      side: 'left',
    },
  ],
};

const checkout: TourDef = {
  id: 'checkout',
  title: 'Thu tiền và lưu phiếu',
  screen: 'Thanh toán',
  summary: 'Tiền mặt, chuyển khoản VietQR, thẻ; lưu phiếu là thợ tự xuống cuối bảng.',
  routes: ['/tickets'],
  perms: ['ticket.create'],
  steps: [
    {
      target: 'ticket-pay',
      route: '/tickets',
      optional: true,
      title: '3. Thu tiền',
      body: 'Chọn cách khách trả: tiền mặt, chuyển khoản (hiện mã VietQR đúng số tiền) hoặc thẻ; khách trả nhiều cách thì chia ra.',
      side: 'left',
    },
    {
      target: 'ticket-save',
      optional: true,
      title: 'Lưu phiếu',
      body: 'Lưu là xong: thợ làm chính tự xuống cuối bảng xoay tua, tiền mặt vào sổ quỹ, hoa hồng tính sẵn cho thợ. Nếu bật tự in, phiếu in ra ngay.',
      side: 'top',
    },
    {
      title: 'Sau khi lưu',
      body: 'Phiếu hiện trong danh sách trong ngày. Bấm phiếu để in lại; người có quyền sửa hoặc hủy phiếu (ghi lý do), hủy phiếu có thể hoàn lượt cho thợ.',
    },
  ],
};

const cash: TourDef = {
  id: 'cash',
  title: 'Thu chi và kiểm két',
  screen: 'Thu chi',
  summary: 'Sổ quỹ tiền mặt, phiếu thu chi khác, kiểm két cuối ngày.',
  routes: ['/cash'],
  perms: ['cash.manage'],
  steps: [
    {
      target: 'cash-book',
      route: '/cash',
      title: 'Sổ quỹ tiền mặt',
      body: 'Tiền mặt của phiếu tự vào sổ quỹ. Tồn đầu, thu, chi và tồn cuối của từng ngày.',
      side: 'right',
    },
    {
      target: 'cash-entry',
      title: 'Phiếu thu, phiếu chi',
      body: 'Ghi các khoản khác: mua thuốc nhuộm, dầu gội, tiền điện nước, ứng lương bằng tiền mặt.',
      side: 'bottom',
    },
    {
      target: 'cash-count',
      title: 'Kiểm két',
      body: 'Cuối ngày đếm tiền thật trong két, phần mềm báo thừa hoặc thiếu so với sổ.',
      side: 'bottom',
    },
  ],
};

const reports: TourDef = {
  id: 'reports',
  title: 'Báo cáo',
  screen: 'Báo cáo',
  summary: 'Doanh thu, số phiếu, theo thợ, dịch vụ bán chạy, lãi lỗ, xuất Excel.',
  routes: ['/dashboard'],
  perms: ['report.view'],
  steps: [
    {
      target: 'reports-period',
      route: '/dashboard',
      title: 'Chọn khoảng ngày',
      body: 'Báo cáo nằm ở màn Tổng quan: chọn hôm nay, tuần này, tháng này, tháng trước hoặc khoảng tùy ý.',
      side: 'bottom',
    },
    {
      target: 'reports-stats',
      optional: true,
      title: 'Số liệu tổng',
      body: 'Doanh thu, số phiếu, trung bình mỗi phiếu, lãi lỗ. Bên dưới là doanh thu theo ngày, theo thợ (lượt xoay tua, khách chỉ định), dịch vụ bán chạy, theo cách thanh toán.',
      side: 'bottom',
    },
    {
      target: 'reports-export',
      title: 'In và xuất Excel',
      body: 'In báo cáo hoặc tải về máy để gửi kế toán, lưu trữ.',
      side: 'left',
    },
  ],
};

const payroll: TourDef = {
  id: 'payroll',
  title: 'Tiền công thợ',
  screen: 'Tiền công',
  summary: 'Hoa hồng theo phiếu, tip, lương cứng, thưởng, phạt, tạm ứng, chốt kỳ.',
  routes: ['/payroll'],
  steps: [
    {
      target: 'payroll-period',
      route: '/payroll',
      title: 'Chọn kỳ',
      body: 'Chọn tháng hoặc khoảng ngày cần xem tiền công.',
      side: 'bottom',
    },
    {
      target: 'payroll-table',
      optional: true,
      title: 'Tiền công từng người',
      body: 'Còn nhận = hoa hồng + tip + thưởng + lương cứng − phạt − tạm ứng. Hoa hồng tính sẵn trên từng phiếu lúc lưu. Thợ chỉ thấy tiền công của mình.',
      side: 'top',
    },
  ],
};

const appearance: TourDef = {
  id: 'appearance',
  title: 'Giao diện và ngôn ngữ',
  summary: 'Tiếng Việt / English, chế độ tối, màu chủ đạo, menu ngang hoặc dọc.',
  routes: ['/settings'],
  steps: [
    {
      target: 'lang-switch',
      route: '/settings',
      title: 'Ngôn ngữ',
      body: 'Đổi giữa tiếng Việt và English. Lưu riêng trên máy này.',
      side: 'bottom',
    },
    {
      target: 'settings-tabs',
      title: 'Giao diện',
      body: 'Tab "Giao diện & ngôn ngữ": chế độ sáng / tối, màu chủ đạo, màu nền menu, menu ngang hoặc dọc, bật tắt hướng dẫn.',
      side: 'bottom',
    },
    {
      target: 'settings-appearance',
      optional: true,
      title: 'Tùy chỉnh giao diện',
      body: 'Đổi xong áp dụng ngay, lưu riêng trên từng máy.',
      side: 'top',
    },
  ],
};

// Chưa có tour "Có gì mới": 0.1.0 là bản đầu tiên. Bản sau thêm TourDef với whatsNewVersion (xem docs/onboarding.md).
export const TOURS: TourDef[] = [welcome, shop, services, staff, rotation, customers, tickets, checkout, cash, reports, payroll, appearance];

/**
 * Hành trình đầy đủ theo một ngày của quán tóc: cài đặt quán → dịch vụ & giá → nhân viên → xoay tua → khách hàng
 * → phiếu dịch vụ → thu tiền, lưu phiếu → thu chi → báo cáo → tiền công. HOLO Salon chưa có màn đặt lịch.
 * Màn người dùng không có quyền thì tự bỏ qua (thợ: Tổng quan → Xoay tua → Tiền công).
 */
export const FULL_JOURNEY: JourneyDef = {
  id: 'journey-full',
  title: 'Hướng dẫn đầy đủ',
  summary: 'Đi lần lượt qua các màn chính, từ cài đặt quán, bảng giá, thợ và xoay tua tới nhập phiếu, thu tiền và xem báo cáo.',
  tourIds: ['welcome', 'shop', 'services', 'staff', 'rotation', 'customers', 'tickets', 'checkout', 'cash', 'reports', 'payroll'],
  autoStartRoles: ['owner'],
};
export const JOURNEYS: JourneyDef[] = [FULL_JOURNEY];

/** Checklist người mới (chỉ hiện cho chủ quán, xem CHECKLIST_PERM). */
export const CHECKLIST: ChecklistItemDef[] = [
  { id: 'shop-info', title: 'Điền thông tin quán', tourId: 'shop', fact: 'shopInfo' },
  { id: 'services', title: 'Lập bảng giá dịch vụ', tourId: 'services', fact: 'hasService' },
  { id: 'staff', title: 'Thêm thợ', tourId: 'staff', fact: 'hasStaff' },
  { id: 'customer', title: 'Thêm khách hàng', tourId: 'customers', fact: 'hasCustomer' },
  { id: 'first-ticket', title: 'Nhập phiếu dịch vụ đầu tiên', tourId: 'tickets', fact: 'hasTicket' },
  { id: 'payroll', title: 'Xem tiền công thợ', tourId: 'payroll', events: ['visit:/payroll'] },
];

/** Quyền cần có để thấy checklist người mới (chủ quán). */
export const CHECKLIST_PERM = 'settings.manage';
