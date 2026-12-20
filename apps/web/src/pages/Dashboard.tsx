// SPDX-License-Identifier: GPL-3.0-or-later
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { ReceiptText, Settings, Users } from 'lucide-react';
import { ROLE_LABELS, type ShopDto } from '@sl/shared';
import { api } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { useApp } from '../lib/store.ts';
import { Card, PageHeader } from '../components/ui.tsx';
import { ReportSection } from './Reports.tsx';
import { OnboardingChecklist } from '../onboarding/index.ts';

export default function Dashboard() {
  const me = useApp((s) => s.me)!;
  const can = useApp((s) => s.can);
  // Người xem được báo cáo: Tổng quan gồm luôn báo cáo (lối tắt thu gọn); người khác thấy hướng dẫn dùng
  const report = can('report.view');
  const shop = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });
  const links = [
    can('ticket.create') && { to: '/tickets', icon: <ReceiptText size={22} />, title: t('Phiếu & xoay tua'), text: t('Bảng xoay tua, nhập phiếu khi cắt xong') },
    can('users.manage') && { to: '/staff', icon: <Users size={22} />, title: t('Nhân viên'), text: t('Thợ và tài khoản đăng nhập cho quản lý, thu ngân') },
    can('settings.manage') && { to: '/settings?tab=shop', icon: <Settings size={22} />, title: t('Thông tin quán'), text: t('Tên quán, địa chỉ, số điện thoại') },
  ].filter(Boolean) as { to: string; icon: React.ReactNode; title: string; text: string }[];
  return (
    <div className="space-y-4">
      <PageHeader title={shop.data?.name ?? 'HOLO Salon'} subtitle={`${me.fullName} · ${t(ROLE_LABELS[me.role])}`} />
      <OnboardingChecklist />
      <div className="grid gap-3 sm:grid-cols-3 print:hidden">
        {links.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className={
              report
                ? 'flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-brand-300 hover:shadow-sm'
                : 'rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-300 hover:shadow-sm'
            }
          >
            <div className="text-brand-600">{l.icon}</div>
            <div className={report ? 'font-semibold' : 'mt-2 font-semibold'}>{l.title}</div>
            {!report && <div className="text-sm text-slate-500">{l.text}</div>}
          </Link>
        ))}
      </div>
      {report ? (
        <ReportSection />
      ) : (
        <Card title={t('Cách quán dùng HOLO Salon')}>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">
            <li>{t('Khách đến: nhìn bảng xoay tua, thợ đứng đầu (đang có mặt, đang rảnh) nhận khách.')}</li>
            <li>{t('Thợ cắt xong mới nhập phiếu: chọn thợ, dịch vụ, cách trả tiền, khách có chỉ định thợ không.')}</li>
            <li>{t('Lưu phiếu: thợ vừa làm tự chuyển xuống cuối bảng, mọi màn hình cập nhật ngay.')}</li>
          </ol>
        </Card>
      )}
    </div>
  );
}
