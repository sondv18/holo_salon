// SPDX-License-Identifier: GPL-3.0-or-later
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ROLE_LABELS, type ShopDto, type UserDto } from '@sl/shared';
import { api, errMsg } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { fmtAgo } from '../lib/format.ts';
import { toast, useApp } from '../lib/store.ts';
import { Appearance } from '../components/Appearance.tsx';
import { Badge, Button, Card, Field, Input, Loading, Modal, PageHeader, Select, Tabs } from '../components/ui.tsx';

type Tab = 'shop' | 'users' | 'appearance' | 'account';

export default function Settings() {
  const can = useApp((s) => s.can);
  // Giữ tab trên địa chỉ (?tab=): đổi ngôn ngữ vẽ lại cả ứng dụng nhưng vẫn ở đúng tab
  const [sp, setSp] = useSearchParams();
  const items: { id: Tab; label: string }[] = [
    ...(can('settings.manage') ? [{ id: 'shop' as Tab, label: t('Thông tin quán') }] : []),
    ...(can('users.manage') ? [{ id: 'users' as Tab, label: t('Tài khoản đăng nhập') }] : []),
    { id: 'appearance', label: t('Giao diện & ngôn ngữ') },
    { id: 'account', label: t('Tài khoản của tôi') },
  ];
  const tab: Tab = items.find((i) => i.id === sp.get('tab'))?.id ?? items[0]!.id;
  const setTab = (v: Tab) => setSp({ tab: v }, { replace: true });
  return (
    <div>
      <PageHeader title={t('Cài đặt')} />
      <Tabs value={tab} onChange={setTab} items={items} />
      {tab === 'shop' && <Shop />}
      {tab === 'users' && <Users />}
      {tab === 'appearance' && <Appearance />}
      {tab === 'account' && <Account />}
    </div>
  );
}

// ---------- thông tin quán
function Shop() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });
  const [f, setF] = useState<ShopDto | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (q.data) setF(q.data);
  }, [q.data]);
  if (!f) return <Loading />;
  const save = async () => {
    setBusy(true);
    try {
      await api.put('/shop', f);
      await qc.invalidateQueries({ queryKey: ['shop'] });
      toast(t('Đã lưu'));
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={t('Thông tin quán')} actions={<Button onClick={save} loading={busy}>{t('Lưu')}</Button>}>
      <p className="mb-3 text-sm text-slate-500">{t('Hiện trên giao diện, màn hình bảng xoay tua và phiếu in.')}</p>
      <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
        <Field label={t('Tên quán')} className="sm:col-span-2">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label={t('Địa chỉ')}>
          <Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        </Field>
        <Field label={t('Số điện thoại')}>
          <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
      </div>
    </Card>
  );
}

// ---------- người dùng
function Users() {
  const q = useQuery({ queryKey: ['users'], queryFn: () => api.get<UserDto[]>('/users') });
  const [edit, setEdit] = useState<UserDto | 'new' | null>(null);
  if (!q.data) return <Loading />;
  return (
    <Card title={t('Người dùng')} actions={<Button onClick={() => setEdit('new')}>{t('+ Thêm người dùng')}</Button>}>
      <p className="mb-3 text-sm text-slate-500">{t('Quán nhỏ chỉ cần một tài khoản ở quầy. Thợ không bắt buộc có tài khoản: chỉ tạo khi muốn thợ tự xem bảng xoay tua và tiền công của mình.')}</p>
      <div className="divide-y divide-slate-100">
        {q.data.map((u) => (
          <button key={u.id} className="flex w-full flex-wrap items-center gap-3 py-2 text-left hover:bg-slate-50" onClick={() => setEdit(u)}>
            <div className="min-w-0 flex-1">
              <div className="font-medium">
                {u.fullName} {!u.active && <Badge>{t('Đã khóa')}</Badge>}
              </div>
              <div className="text-xs text-slate-500">@{u.username}</div>
            </div>
            <Badge color={u.role === 'barber' ? 'slate' : 'brand'}>{t(ROLE_LABELS[u.role])}</Badge>
            <span className="w-32 text-right text-xs text-slate-500">{u.lastLoginAt ? fmtAgo(u.lastLoginAt) : t('chưa đăng nhập')}</span>
          </button>
        ))}
      </div>
      {edit && <UserDialog u={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </Card>
  );
}

function UserDialog({ u, onClose }: { u: UserDto | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ username: u?.username ?? '', fullName: u?.fullName ?? '', role: (u?.role === 'owner' ? 'manager' : (u?.role ?? 'cashier')) as 'manager' | 'cashier' | 'barber', password: '', active: u?.active ?? true });
  const [busy, setBusy] = useState(false);
  const owner = u?.role === 'owner';
  const save = async () => {
    setBusy(true);
    try {
      const body = { ...f, password: f.password || undefined };
      if (u) await api.put(`/users/${u.id}`, body);
      else await api.post('/users', body);
      await qc.invalidateQueries({ queryKey: ['users'] });
      toast(t('Đã lưu'));
      onClose();
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={u ? t('Sửa người dùng') : t('Thêm người dùng')}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('Hủy')}
          </Button>
          <Button onClick={save} loading={busy}>
            {t('Lưu')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label={t('Họ tên')}>
          <Input value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
        </Field>
        <Field label={t('Tên đăng nhập')}>
          <Input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="off" />
        </Field>
        <Field label={u ? t('Mật khẩu mới (để trống nếu không đổi)') : t('Mật khẩu (tối thiểu 8 ký tự)')}>
          <Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" />
        </Field>
        {!owner && (
          <>
            <Field label={t('Vai trò')}>
              <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as any })}>
                <option value="manager">{t('Quản lý (điều hành ca, chỉnh lượt, sửa hủy phiếu, thu chi, báo cáo)')}</option>
                <option value="cashier">{t('Thu ngân (nhập phiếu, thu tiền, khách hàng)')}</option>
                <option value="barber">{t('Thợ (xem bảng xoay tua, tiền công của mình)')}</option>
              </Select>
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> {t('Cho phép đăng nhập')}
            </label>
          </>
        )}
      </div>
    </Modal>
  );
}

// ---------- tài khoản
function Account() {
  const me = useApp((s) => s.me)!;
  const [f, setF] = useState({ current: '', next: '', next2: '' });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (f.next !== f.next2) return toast(t('Hai mật khẩu không khớp'), 'error');
    setBusy(true);
    try {
      await api.post('/auth/password', { current: f.current, next: f.next });
      setF({ current: '', next: '', next2: '' });
      toast(t('Đã đổi mật khẩu'));
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={`${me.fullName} (@${me.username})`}>
      <div className="max-w-sm space-y-3">
        <Field label={t('Mật khẩu hiện tại')}>
          <Input type="password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} autoComplete="current-password" />
        </Field>
        <Field label={t('Mật khẩu mới')}>
          <Input type="password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} autoComplete="new-password" />
        </Field>
        <Field label={t('Nhập lại mật khẩu mới')}>
          <Input type="password" value={f.next2} onChange={(e) => setF({ ...f, next2: e.target.value })} autoComplete="new-password" />
        </Field>
        <Button onClick={save} loading={busy} disabled={!f.current || f.next.length < 8}>
          {t('Đổi mật khẩu')}
        </Button>
      </div>
    </Card>
  );
}
