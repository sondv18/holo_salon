// SPDX-License-Identifier: GPL-3.0-or-later
// Phiếu dịch vụ: cắt xong mới nhập. Chọn thợ → dịch vụ → thu tiền → Lưu (dưới 10 giây). Lưu là tự xoay tua.
// Bảng xoay tua nằm ngay trên màn này: cột phải ở màn rộng, trên cùng ở màn hẹp.
import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Ban, Check, Search, Minus, Pencil, Plus, Printer, ReceiptText, Trash2, X } from 'lucide-react';
import { PAY_METHOD_LABELS, PAY_METHODS, type PayMethod, type ServiceDto, type ShopDto, type StaffDto, type TicketDayDto, type TicketDto, type TicketSaveResultDto } from '@sl/shared';
import { api, errMsg } from '../lib/api.ts';
import { t } from '../lib/i18n.ts';
import { fmtVnd } from '../lib/format.ts';
import { newKey } from '../lib/live.ts';
import { toast, useApp } from '../lib/store.ts';
import { QrImage } from '../components/QrImage.tsx';
import { Badge, Button, Card, Empty, Field, Input, Loading, Modal, PageHeader, Select, cx } from '../components/ui.tsx';
import { RotationPanel, useRotation } from './Rotation.tsx';
import { CustomerPicker } from './Customers.tsx';
import { printTicket } from '../lib/print.ts';

const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Tickets() {
  const can = useApp((s) => s.can);
  const [day, setDay] = useState<string | null>(null);
  const canTicket = can('ticket.create');
  const q = useQuery({ queryKey: ['tickets', day], queryFn: () => api.get<TicketDayDto>(`/tickets${day ? `?day=${day}` : ''}`), refetchInterval: 30_000, enabled: canTicket });
  const [form, setForm] = useState<TicketDto | 'new' | null>(null);
  const [view, setView] = useState<TicketDto | null>(null);
  const d = q.data;
  // Thợ (không nhập phiếu): chỉ bảng xoay tua
  if (!canTicket) return <RotationPanel />;
  return (
    <div>
      <PageHeader
        title={t('Phiếu dịch vụ')}
        subtitle={t('Cắt xong mới nhập phiếu. Lưu phiếu là thợ tự xuống cuối bảng xoay tua.')}
        actions={
          <>
            <Input type="date" value={day ?? d?.day ?? ''} onChange={(e) => setDay(e.target.value || null)} className="w-44!" />
            <Button data-tour="tickets-new" onClick={() => setForm('new')} className="h-12 px-6 text-base">
              <Plus size={18} /> {t('Phiếu mới')}
            </Button>
          </>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="xl:order-last xl:sticky xl:top-0">
          <RotationPanel compact />
        </div>
        <div data-tour="tickets-list" className="min-w-0">
          {!d ? (
            <Loading />
          ) : (
            <>
              <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <Stat label={t('Số phiếu')} value={String(d.count)} />
                <Stat label={t('Doanh thu')} value={fmtVnd(d.revenue)} strong />
                {PAY_METHODS.map((m) => (
                  <Stat key={m} label={t(PAY_METHOD_LABELS[m])} value={fmtVnd(d.byMethod[m])} />
                ))}
              </div>
              <Card>
                {d.tickets.length === 0 ? (
                  <Empty icon={<ReceiptText size={32} />} title={t('Chưa có phiếu nào trong ngày')}>
                    {t('Khách cắt xong thì bấm Phiếu mới.')}
                  </Empty>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs text-slate-500">
                        <tr>
                          <th className="py-1 pr-3">{t('Mã')}</th>
                          <th className="pr-3">{t('Giờ')}</th>
                          <th className="pr-3">{t('Thợ')}</th>
                          <th className="pr-3">{t('Dịch vụ')}</th>
                          <th className="pr-3">{t('Thanh toán')}</th>
                          <th className="pr-3 text-right">{t('Tổng')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {d.tickets.map((tk) => (
                          <tr key={tk.id} className={cx('cursor-pointer hover:bg-slate-50', tk.status === 'cancelled' && 'text-slate-400 line-through')} onClick={() => setView(tk)}>
                            <td className="whitespace-nowrap py-2 pr-3 font-mono text-xs">{tk.code}</td>
                            <td className="pr-3">{time(tk.createdAt)}</td>
                            <td className="whitespace-nowrap pr-3 font-medium">
                              {tk.mainStaffName} {tk.designated && <Badge color="violet">{t('Chỉ định')}</Badge>}
                            </td>
                            <td className="pr-3">{tk.lines.map((l) => (l.qty > 1 ? `${l.name} ×${l.qty}` : l.name)).join(', ')}</td>
                            <td className="pr-3 text-xs">{tk.payments.map((p) => t(PAY_METHOD_LABELS[p.method])).join(' + ')}</td>
                            <td className="whitespace-nowrap pr-3 text-right font-semibold">{tk.status === 'cancelled' ? <Badge color="red">{t('Đã hủy')}</Badge> : fmtVnd(tk.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
      {form && <TicketForm edit={form === 'new' ? null : form} onClose={() => setForm(null)} />}
      {view && (
        <TicketView
          tk={view}
          onClose={() => setView(null)}
          onEdit={
            can('ticket.edit') && view.status === 'done'
              ? () => {
                  setForm(view);
                  setView(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={cx('mt-0.5 font-bold', strong ? 'text-xl text-brand-700' : 'text-lg text-slate-900')}>{value}</div>
    </div>
  );
}

function showResult(r: TicketSaveResultDto, created: boolean) {
  const parts = [created ? t('Đã lưu phiếu {code}', { code: r.ticket.code }) : t('Đã cập nhật phiếu {code}', { code: r.ticket.code })];
  if (r.rotation.moved) parts.push(t('{name} xuống cuối bảng', { name: r.ticket.mainStaffName }));
  if (r.rotation.refunded) parts.push(t('đã hoàn lượt'));
  if (r.rotation.note) parts.push(t(r.rotation.note));
  toast(parts.join(' · '), r.rotation.refunded === false ? 'info' : 'ok');
}

interface Line {
  serviceId: string;
  qty: number;
  price: number;
  staffId: string | null;
}

function TicketForm({ edit, onClose }: { edit: TicketDto | null; onClose: () => void }) {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const canPrice = can('ticket.price');
  const rot = useRotation();
  const services = useQuery({ queryKey: ['services'], queryFn: () => api.get<ServiceDto[]>('/services') });
  const staff = useQuery({ queryKey: ['staff'], queryFn: () => api.get<StaffDto[]>('/staff') });
  const [key] = useState(newKey);
  const [mainId, setMainId] = useState<string | null>(edit?.mainStaffId ?? null);
  const [designated, setDesignated] = useState(edit?.designated ?? false);
  const [lines, setLines] = useState<Line[]>(edit?.lines.map((l) => ({ serviceId: l.serviceId, qty: l.qty, price: l.price, staffId: l.staffId === edit.mainStaffId ? null : l.staffId })) ?? []);
  const [discount, setDiscount] = useState(edit?.discount ?? 0);
  const [method, setMethod] = useState<PayMethod>(edit?.payments.length === 1 ? edit.payments[0]!.method : 'cash');
  const [split, setSplit] = useState<Record<PayMethod, number> | null>(
    edit && edit.payments.length > 1 ? (Object.fromEntries(PAY_METHODS.map((m) => [m, edit.payments.find((p) => p.method === m)?.amount ?? 0])) as Record<PayMethod, number>) : null,
  );
  const [note, setNote] = useState(edit?.note ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [customer, setCustomer] = useState<{ id: string; name: string; phone: string } | null>(
    edit?.customerId ? { id: edit.customerId, name: edit.customerName ?? '', phone: edit.customerPhone ?? '' } : null,
  );
  // Tip theo thợ (TC-03); staffId null = thợ chính
  const [tips, setTips] = useState<{ staffId: string | null; amount: number }[]>(edit?.tips.map((x) => ({ staffId: x.staffId === edit.mainStaffId ? null : x.staffId, amount: x.amount })) ?? []);
  const shop = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });

  const svcById = useMemo(() => new Map((services.data ?? []).map((s) => [s.id, s])), [services.data]);
  const groups = useMemo(() => {
    const m = new Map<string, ServiceDto[]>();
    for (const s of services.data ?? []) if (s.active) m.set(s.groupName, [...(m.get(s.groupName) ?? []), s]);
    return [...m.entries()];
  }, [services.data]);
  // Quán nhiều dịch vụ: tìm nhanh (bỏ dấu) + lọc theo nhóm, mặc định nhóm Hay dùng (bán nhiều nhất 30 ngày)
  const popular = useQuery({ queryKey: ['services-popular'], queryFn: () => api.get<string[]>('/services/popular'), staleTime: 300_000 });
  const activeSvc = useMemo(() => groups.flatMap(([, l]) => l), [groups]);
  const many = activeSvc.length > 12;
  const hot = useMemo(() => {
    const ids = popular.data ?? [];
    const list = ids.map((id) => activeSvc.find((s) => s.id === id)).filter((s): s is ServiceDto => !!s);
    // Chưa đủ 8 (quán mới, ít phiếu): bù bằng các dịch vụ đầu bảng giá
    for (const x of activeSvc) if (list.length < 8 && !list.includes(x)) list.push(x);
    return list;
  }, [popular.data, activeSvc]);
  const [svcTab, setSvcTab] = useState<string>('#hot');
  const [svcQ, setSvcQ] = useState('');
  const shown: [string, ServiceDto[]][] = useMemo(() => {
    if (!many) return groups;
    const k = fold(svcQ.trim());
    if (k) return [['', activeSvc.filter((s) => fold(`${s.name} ${s.groupName}`).includes(k))]];
    if (svcTab === '#hot') return [['', hot]];
    if (svcTab === '#all') return groups;
    return groups.filter(([g]) => g === svcTab);
  }, [many, groups, activeSvc, hot, svcTab, svcQ]);
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const total = Math.max(0, subtotal - discount);
  const tipTotal = tips.reduce((a, x) => a + x.amount, 0);
  const due = total + tipTotal;
  const payments = split ? PAY_METHODS.filter((m) => split[m] > 0).map((m) => ({ method: m, amount: split[m] })) : [{ method, amount: due }];
  const paid = payments.reduce((a, p) => a + p.amount, 0);
  const transfer = payments.find((p) => p.method === 'transfer')?.amount ?? 0;
  const qr = useQuery({
    queryKey: ['vietqr', transfer],
    queryFn: () => api.get<{ payload: string | null; accountNo?: string; accountName?: string }>(`/vietqr?amount=${transfer}`),
    enabled: transfer > 0,
  });

  const add = (s: ServiceDto) =>
    setLines((ls) => {
      const i = ls.findIndex((l) => l.serviceId === s.id && l.staffId === null);
      if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, qty: l.qty + 1 } : l));
      return [...ls, { serviceId: s.id, qty: 1, price: s.price, staffId: null }];
    });
  const setLine = (i: number, p: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l)).filter((l) => l.qty > 0));

  // Thợ để chọn: người đang trong ca theo thứ tự lượt, rồi người nghỉ tạm, người đã ra ca (nhập bù)
  const queue = rot.data?.queue ?? [];
  const others = [...(rot.data?.onBreak ?? []), ...(rot.data?.off ?? [])];
  const staffName = (id: string) => staff.data?.find((s) => s.id === id)?.name ?? '';
  const ready = mainId && lines.length > 0 && paid === due && (!edit || reason.trim());
  const missing = !mainId
    ? t('Chưa chọn thợ làm chính (mục 1)')
    : lines.length === 0
      ? t('Chưa chọn dịch vụ')
      : paid !== due
        ? t('Tiền thanh toán phải bằng tổng phiếu')
        : edit && !reason.trim()
          ? t('Nhập lý do sửa phiếu')
          : '';
  const staffBox = useRef<HTMLElement>(null);
  const [flash, setFlash] = useState(false);

  const save = async () => {
    if (!ready) {
      toast(missing, 'error');
      if (!mainId) {
        staffBox.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setFlash(true);
        setTimeout(() => setFlash(false), 1500);
      }
      return;
    }
    setBusy(true);
    const body = {
      mainStaffId: mainId,
      designated,
      lines: lines.map((l) => ({ serviceId: l.serviceId, qty: l.qty, price: l.price, staffId: l.staffId })),
      discount,
      payments,
      tips: tips.filter((x) => x.amount > 0).map((x) => ({ staffId: x.staffId ?? mainId, amount: x.amount })),
      customerId: customer?.id ?? null,
      note,
    };
    try {
      const r = edit ? await api.put<TicketSaveResultDto>(`/tickets/${edit.id}`, { ...body, reason }) : await api.post<TicketSaveResultDto>('/tickets', { ...body, clientKey: key });
      showResult(r, !edit);
      if (!edit && shop.data?.autoPrint) void printTicket(r.ticket.id);
      void qc.invalidateQueries({ queryKey: ['tickets'] });
      void qc.invalidateQueries({ queryKey: ['rotation'] });
      onClose();
    } catch (e) {
      toast(errMsg(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!services.data || !staff.data || !rot.data) return null;
  // Nút thợ: số thứ tự trên bảng xoay tua + tên. Chỉ thợ ĐÃ CHỌN mới tô màu (kèm dấu tích);
  // người đến lượt chỉ có chữ nhỏ "đến lượt", trông như mọi nút khác để không hiểu lầm là đã chọn.
  const chip = (id: string, name: string, pos: number | null) => {
    const on = mainId === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setMainId(id)}
        className={cx(
          'flex min-h-11 items-center gap-2 rounded-lg border-2 px-3 py-1.5 text-left transition-colors',
          on ? 'border-brand-600 bg-brand-600 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300',
        )}
      >
        {on ? (
          <Check size={16} className="shrink-0" />
        ) : (
          pos !== null && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1 text-xs font-semibold text-slate-500">{pos + 1}</span>
        )}
        <span className="leading-tight">
          <span className="block font-semibold">{name}</span>
          {pos === 0 && <span className={cx('block text-[11px]', on ? 'text-white/80' : 'text-slate-500')}>{t('đến lượt')}</span>}
        </span>
      </button>
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide="full"
      title={edit ? t('Sửa phiếu {code}', { code: edit.code }) : t('Phiếu mới')}
      footer={
        <div className="flex w-full flex-wrap items-center gap-3">
          <div className="mr-auto text-sm">
            {missing && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-800">
                <AlertCircle size={16} /> {missing}
              </span>
            )}
          </div>
          <Button variant="ghost" onClick={onClose}>
            {t('Hủy')}
          </Button>
          <Button data-tour="ticket-save" onClick={save} loading={busy} className={cx('h-12 min-w-48 px-6 text-base', !ready && 'opacity-60')}>
            {t('Lưu phiếu')} · {fmtVnd(due)}
          </Button>
        </div>
      }
    >
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:h-[calc(100vh-12rem)] xl:grid-cols-[minmax(0,1fr)_380px_280px]">
        <div className="space-y-4 lg:row-span-2 xl:flex xl:max-h-[calc(100vh-12rem)] xl:flex-col xl:space-y-3">
          <section ref={staffBox} data-tour="ticket-staff" className={cx('-m-2 shrink-0 rounded-lg p-2 transition-colors', flash && 'bg-amber-100 ring-2 ring-amber-400')}>
            <h4 className="mb-2 text-sm font-semibold text-slate-500">
              {t('1. Thợ làm chính')} {!mainId && <span className="font-normal text-amber-700">· {t('bấm chọn người vừa làm')}</span>}
            </h4>
            {queue.length === 0 && others.length === 0 ? (
              <p className="text-sm text-slate-500">{t('Chưa có thợ. Thêm thợ ở Cài đặt → Thợ.')}</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">{queue.map((s, i) => chip(s.staffId, s.name, i))}</div>
                {others.length > 0 && (
                  <details className="mt-2" open={!!mainId && !queue.some((s) => s.staffId === mainId)}>
                    <summary className="cursor-pointer text-xs text-slate-500">{t('Thợ khác (đang nghỉ, chưa vào ca)')}</summary>
                    <div className="mt-2 flex flex-wrap gap-2">{others.map((s) => chip(s.staffId, s.name, null))}</div>
                  </details>
                )}
                {edit && !queue.concat(others).some((s) => s.staffId === mainId) && mainId && <div className="mt-2 text-sm">{staffName(mainId)}</div>}
              </>
            )}
            <label className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4" checked={designated} onChange={(e) => setDesignated(e.target.checked)} />
              {t('Khách chỉ định thợ này')}
              {designated && !rot.data.policy.designatedCounts && <span className="text-xs text-slate-500">({t('không tính lượt')})</span>}
            </label>
          </section>
          <section data-tour="ticket-services" className="xl:flex xl:min-h-0 xl:flex-1 xl:flex-col">
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h4 className="text-sm font-semibold text-slate-500">{t('2. Dịch vụ')}</h4>
              {many && (
                <div className="relative min-w-40 flex-1">
                  <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input value={svcQ} onChange={(e) => setSvcQ(e.target.value)} placeholder={t('Tìm dịch vụ…')} className="h-9 pl-8" />
                </div>
              )}
            </div>
            {many && !svcQ.trim() && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {[['#hot', t('Hay dùng')], ['#all', t('Tất cả')], ...groups.map(([g]) => [g, g || t('Khác')])].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSvcTab(k!)}
                    className={cx(
                      'rounded-full border px-3 py-1 text-sm',
                      svcTab === k ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {groups.length === 0 && <p className="text-sm text-slate-500">{t('Chưa có dịch vụ. Thêm ở Cài đặt → Dịch vụ & giá.')}</p>}
            {many && shown.every(([, l]) => l.length === 0) && <p className="text-sm text-slate-500">{t('Không có dịch vụ nào khớp.')}</p>}
            <div className="xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:pr-1">
              {shown.map(([g, list]) => (
                <div key={g} className="mb-2">
                  {g && <div className="mb-1 text-[11px] font-semibold uppercase text-slate-400">{g}</div>}
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
                    {list.map((s) => {
                      const n = lines.filter((l) => l.serviceId === s.id).reduce((a, l) => a + l.qty, 0);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            add(s);
                            setSvcQ('');
                          }}
                          className={cx('relative min-h-12 rounded-lg border-2 px-3 py-1.5 text-left', n ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white hover:border-brand-300')}
                        >
                          <div className="font-semibold leading-tight text-slate-900">{s.name}</div>
                          <div className="text-sm text-slate-500">{fmtVnd(s.price)}</div>
                          {n > 0 && <span className="absolute right-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-bold text-white">{n}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div data-tour="ticket-lines" className="space-y-3 rounded-xl bg-slate-50 p-3 xl:max-h-[calc(100vh-12rem)] xl:overflow-y-auto">
          {can('customer.manage') && (
            <section>
              <h4 className="mb-2 text-sm font-semibold text-slate-500">{t('Khách')}</h4>
              <CustomerPicker value={customer} onChange={setCustomer} />
            </section>
          )}
          <section>
            <h4 className="mb-2 text-sm font-semibold text-slate-500">{t('Phiếu')}</h4>
            {lines.length === 0 ? (
              <p className="text-sm text-slate-400">{t('Bấm vào dịch vụ để thêm.')}</p>
            ) : (
              <ul className="space-y-2">
                {lines.map((l, i) => (
                  <li key={i} className="rounded-lg bg-white px-2 py-1.5 shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="flex-1 font-medium">{svcById.get(l.serviceId)?.name ?? edit?.lines.find((x) => x.serviceId === l.serviceId)?.name}</span>
                      <Button size="xs" variant="ghost" onClick={() => setLine(i, { qty: l.qty - 1 })} aria-label={t('Bớt')}>
                        {l.qty === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                      </Button>
                      <span className="w-5 text-center font-semibold">{l.qty}</span>
                      <Button size="xs" variant="ghost" onClick={() => setLine(i, { qty: l.qty + 1 })} aria-label={t('Thêm')}>
                        <Plus size={14} />
                      </Button>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-sm">
                      {canPrice ? (
                        <Input type="number" min={0} step={1000} value={l.price} onChange={(e) => setLine(i, { price: Math.max(0, Number(e.target.value) || 0) })} className="h-8 w-24!" />
                      ) : (
                        <span className="w-28">{fmtVnd(l.price)}</span>
                      )}
                      <Select
                        value={l.staffId ?? ''}
                        onChange={(e) => setLine(i, { staffId: e.target.value || null })}
                        className="h-8 flex-1 text-xs"
                        title={t('Thợ làm dòng này (thợ phụ không tính lượt)')}
                      >
                        <option value="">{t('Thợ chính')}</option>
                        {staff.data
                          .filter((s) => s.active && s.isBarber && s.id !== mainId)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {t('Thợ phụ: {name}', { name: s.name })}
                            </option>
                          ))}
                      </Select>
                      <span className="w-24 text-right font-semibold">{fmtVnd(l.price * l.qty)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {canPrice && (
            <Field label={t('Giảm giá (đồng)')}>
              <Input type="number" min={0} step={1000} value={discount || ''} onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
          )}
          <section>
            {tips.map((tp, i) => (
              <div key={i} className="mb-2 flex items-center gap-2">
                <span className="w-10 text-sm text-slate-500">{t('Tip')}</span>
                <Input
                  type="number"
                  min={0}
                  step={1000}
                  value={tp.amount || ''}
                  onChange={(e) => setTips(tips.map((x, j) => (j === i ? { ...x, amount: Math.max(0, Number(e.target.value) || 0) } : x)))}
                  className="h-9 w-28!"
                  autoFocus={!tp.amount}
                />
                <Select value={tp.staffId ?? ''} onChange={(e) => setTips(tips.map((x, j) => (j === i ? { ...x, staffId: e.target.value || null } : x)))} className="h-9 flex-1 text-xs">
                  <option value="">{t('Cho thợ chính')}</option>
                  {staff.data
                    .filter((x) => x.active && x.isBarber && x.id !== mainId)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {t('Cho {name}', { name: x.name })}
                      </option>
                    ))}
                </Select>
                <button type="button" className="rounded p-1 text-slate-400 hover:bg-slate-200" onClick={() => setTips(tips.filter((_, j) => j !== i))} aria-label={t('Bỏ tip')}>
                  <X size={14} />
                </button>
              </div>
            ))}
            <button type="button" className="text-xs text-brand-700 hover:underline" onClick={() => setTips([...tips, { staffId: null, amount: 0 }])}>
              + {t('Khách tip cho thợ')}
            </button>
          </section>
        </div>

        <div className="space-y-3 rounded-xl bg-slate-50 p-3 xl:max-h-[calc(100vh-12rem)] xl:overflow-y-auto">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-slate-500">{t('Tổng')}</span>
              <span className="text-2xl font-bold text-slate-900">{fmtVnd(total)}</span>
            </div>
            {tipTotal > 0 && (
              <div className="flex justify-between text-sm text-slate-600">
                <span>{t('Khách trả (gồm tip {n})', { n: fmtVnd(tipTotal) })}</span>
                <b>{fmtVnd(due)}</b>
              </div>
            )}
          </div>
          <section data-tour="ticket-pay">
            <h4 className="mb-2 text-sm font-semibold text-slate-500">{t('3. Thu tiền')}</h4>
            {!split ? (
              <div className="grid grid-cols-3 gap-2">
                {PAY_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={cx('min-h-12 rounded-lg border-2 px-2 text-sm font-semibold', method === m ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-700')}
                  >
                    {t(PAY_METHOD_LABELS[m])}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {PAY_METHODS.map((m) => (
                  <div key={m} className="flex items-center gap-2">
                    <span className="w-28 text-sm">{t(PAY_METHOD_LABELS[m])}</span>
                    <Input type="number" min={0} step={1000} value={split[m] || ''} onChange={(e) => setSplit({ ...split, [m]: Math.max(0, Number(e.target.value) || 0) })} className="h-9" />
                  </div>
                ))}
                <div className={cx('text-right text-sm', paid === due ? 'text-emerald-700' : 'text-red-600')}>{t('Đã nhập {paid} / {total}', { paid: fmtVnd(paid), total: fmtVnd(due) })}</div>
              </div>
            )}
            <button
              type="button"
              className="mt-2 text-xs text-brand-700 hover:underline"
              onClick={() => setSplit(split ? null : (Object.fromEntries(PAY_METHODS.map((m) => [m, m === method ? due : 0])) as Record<PayMethod, number>))}
            >
              {split ? t('Trả một cách') : t('Khách trả nhiều cách')}
            </button>
            {transfer > 0 && (
              <div className="mt-3 flex flex-col items-center rounded-lg bg-white p-3 text-center text-sm">
                {qr.data?.payload ? (
                  <>
                    <QrImage text={qr.data.payload} size={150} />
                    <div className="mt-1 font-semibold">{fmtVnd(transfer)}</div>
                    <div className="text-xs text-slate-500">
                      {qr.data.accountName} · {qr.data.accountNo}
                    </div>
                  </>
                ) : qr.data ? (
                  <span className="text-xs text-slate-500">{t('Nhập tài khoản ngân hàng ở Cài đặt → Thông tin quán để hiện mã QR chuyển khoản.')}</span>
                ) : null}
              </div>
            )}
          </section>
          <Field label={t('Ghi chú')}>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {edit && (
            <Field label={t('Lý do sửa (bắt buộc)')}>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
        </div>
      </div>
    </Modal>
  );
}

function TicketView({ tk, onClose, onEdit }: { tk: TicketDto; onClose: () => void; onEdit?: () => void }) {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    setBusy(true);
    try {
      const r = await api.post<TicketSaveResultDto>(`/tickets/${tk.id}/cancel`, { reason });
      const parts = [t('Đã hủy phiếu {code}', { code: tk.code })];
      if (r.rotation.refunded) parts.push(t('đã hoàn lượt cho {name}', { name: tk.mainStaffName }));
      if (r.rotation.note) parts.push(t(r.rotation.note));
      toast(parts.join(' · '), r.rotation.refunded === false ? 'info' : 'ok');
      void qc.invalidateQueries({ queryKey: ['tickets'] });
      void qc.invalidateQueries({ queryKey: ['rotation'] });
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
      title={`${t('Phiếu')} ${tk.code}`}
      footer={
        cancelling ? (
          <>
            <Button variant="ghost" onClick={() => setCancelling(false)}>
              {t('Thôi')}
            </Button>
            <Button variant="danger" onClick={cancel} loading={busy} disabled={!reason.trim()}>
              {t('Xác nhận hủy')}
            </Button>
          </>
        ) : (
          <>
            {can('ticket.edit') && tk.status === 'done' && (
              <Button variant="outline" className="mr-auto text-red-700" onClick={() => setCancelling(true)}>
                <Ban size={16} /> {t('Hủy phiếu')}
              </Button>
            )}
            <Button variant="outline" onClick={() => void printTicket(tk.id)}>
              <Printer size={16} /> {t('In')}
            </Button>
            {onEdit && (
              <Button variant="outline" onClick={onEdit}>
                <Pencil size={16} /> {t('Sửa')}
              </Button>
            )}
            <Button onClick={onClose}>{t('Đóng')}</Button>
          </>
        )
      }
    >
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <span>
            {t('Thợ')}: <b>{tk.mainStaffName}</b> {tk.designated && <Badge color="violet">{t('Chỉ định')}</Badge>}
          </span>
          <span>
            {t('Giờ')}: {new Date(tk.createdAt).toLocaleString()}
          </span>
          {tk.createdBy && (
            <span>
              {t('Người nhập')}: {tk.createdBy}
            </span>
          )}
          <span>{tk.countedTurn ? t('Có tính lượt') : t('Không tính lượt')}</span>
        </div>
        {tk.status === 'cancelled' && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-red-800">
            {t('Đã hủy')}: {tk.cancelReason}
          </div>
        )}
        <table className="w-full">
          <tbody className="divide-y divide-slate-100">
            {tk.lines.map((l, i) => (
              <tr key={i}>
                <td className="py-1.5">
                  {l.name} {l.qty > 1 && `×${l.qty}`}
                  {l.staffId !== tk.mainStaffId && <div className="text-xs text-slate-500">{t('Thợ phụ: {name}', { name: l.staffName })}</div>}
                </td>
                <td className="text-right">{fmtVnd(l.amount)}</td>
              </tr>
            ))}
            {tk.discount > 0 && (
              <tr>
                <td className="py-1.5 text-slate-500">{t('Giảm giá')}</td>
                <td className="text-right">-{fmtVnd(tk.discount)}</td>
              </tr>
            )}
            <tr className="font-bold">
              <td className="py-1.5">{t('Tổng')}</td>
              <td className="text-right">{fmtVnd(tk.total)}</td>
            </tr>
          </tbody>
        </table>
        {tk.tips.length > 0 && <div className="text-slate-600">{tk.tips.map((x) => t('Tip {name} {n}', { name: x.staffName, n: fmtVnd(x.amount) })).join(' · ')}</div>}
        <div className="text-slate-600">{tk.payments.map((p) => `${t(PAY_METHOD_LABELS[p.method])} ${fmtVnd(p.amount)}`).join(' · ')}</div>
        {tk.customerId && (
          <div className="text-slate-600">
            {t('Khách')}: <b>{tk.customerName || t('(chưa có tên)')}</b> {tk.customerPhone}
          </div>
        )}
        {tk.note && <div className="text-slate-600">{tk.note}</div>}
        {cancelling && (
          <Field label={t('Lý do hủy (bắt buộc)')}>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </Field>
        )}
      </div>
    </Modal>
  );
}

/** Chuỗi so khớp không dấu, không phân biệt hoa thường (đ → d). */
function fold(x: string): string {
  return x.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
}
