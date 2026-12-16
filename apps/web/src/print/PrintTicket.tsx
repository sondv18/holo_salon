// SPDX-License-Identifier: GPL-3.0-or-later
// Phiếu in khổ máy in nhiệt 80mm hoặc 58mm (PH-09).
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { PAY_METHOD_LABELS, type ShopDto, type TicketDto } from '@sl/shared';
import { api } from '../lib/api.ts';
import { autoPrint } from '../lib/print.ts';
import { t } from '../lib/i18n.ts';
import { fmtNum } from '../lib/format.ts';
import { QrImage } from '../components/QrImage.tsx';

const Line = ({ l, r, b }: { l: string; r: string; b?: boolean }) => (
  <div className={`row ${b ? 'b' : ''}`}>
    <span>{l}</span>
    <span>{r}</span>
  </div>
);

export default function PrintTicket() {
  const { id } = useParams();
  const shop = useQuery({ queryKey: ['shop'], queryFn: () => api.get<ShopDto>('/shop') });
  const tk = useQuery({ queryKey: ['ticket', id], queryFn: () => api.get<TicketDto>(`/tickets/${id}`) });
  const transfer = tk.data?.payments.find((p) => p.method === 'transfer')?.amount ?? 0;
  const qr = useQuery({ queryKey: ['vietqr', transfer], queryFn: () => api.get<{ payload: string | null }>(`/vietqr?amount=${transfer}`), enabled: transfer > 0 });
  const ready = !!shop.data && !!tk.data && (transfer === 0 || !!qr.data);
  useEffect(() => {
    if (ready) autoPrint();
  }, [ready]);
  if (!shop.data || !tk.data) return null;
  const s = shop.data;
  const d = tk.data;
  const w = s.paperWidth === '58' ? 58 : 80;
  return (
    <div className="receipt" style={{ width: `${w - 6}mm` }}>
      <style>{`
        @page { size: ${w}mm auto; margin: 0; }
        html, body, #root { height: auto; background: #fff; }
        body { margin: 0; }
        .receipt { margin: 0 auto; padding: 2mm 3mm; font-family: Arial, 'Segoe UI', sans-serif; font-size: ${w === 58 ? 10 : 12}px; color: #000; line-height: 1.3; }
        .receipt .c { text-align: center; }
        .receipt .b { font-weight: bold; }
        .receipt .big { font-size: ${w === 58 ? 13 : 16}px; font-weight: bold; }
        .receipt hr { border: 0; border-top: 1px dashed #000; margin: 4px 0; }
        .receipt .row { display: flex; justify-content: space-between; gap: 4px; }
        .receipt .muted { font-size: 0.9em; }
        @media screen { body { background: #e2e8f0; } .receipt { background: #fff; margin: 16px auto; box-shadow: 0 1px 4px rgba(0,0,0,.2); } }
      `}</style>
      <div className="c">
        <div className="big">{s.name}</div>
        {s.address && <div>{s.address}</div>}
        {s.phone && <div>{t('ĐT: {phone}', { phone: s.phone })}</div>}
      </div>
      <hr />
      <div className="c b">{t('PHIẾU DỊCH VỤ')}</div>
      <div className="c">{d.code}</div>
      {d.status === 'cancelled' && <div className="c b">{t('ĐÃ HỦY')}</div>}
      <div>{new Date(d.createdAt).toLocaleString()}</div>
      <div>
        {t('Thợ')}: {d.mainStaffName}
      </div>
      {d.customerId && (
        <div>
          {t('Khách')}: {d.customerName || d.customerPhone}
        </div>
      )}
      <hr />
      {d.lines.map((l, i) => (
        <div key={i}>
          <div>{l.name}</div>
          <Line l={`${l.qty} × ${fmtNum(l.price)}`} r={fmtNum(l.amount)} />
          {l.staffId !== d.mainStaffId && <div className="muted">{t('Thợ phụ: {name}', { name: l.staffName })}</div>}
        </div>
      ))}
      <hr />
      {d.discount > 0 && <Line l={t('Giảm giá')} r={`-${fmtNum(d.discount)}`} />}
      <Line l={t('Tổng')} r={fmtNum(d.total)} b />
      {d.tipTotal > 0 && <Line l={t('Tip')} r={fmtNum(d.tipTotal)} />}
      {d.payments.map((p) => (
        <Line key={p.method} l={t(PAY_METHOD_LABELS[p.method])} r={fmtNum(p.amount)} />
      ))}
      {qr.data?.payload && (
        <div className="c" style={{ marginTop: 6 }}>
          <QrImage text={qr.data.payload} size={w === 58 ? 130 : 170} />
          <div className="muted">
            {s.bankAccountName} · {s.bankAccountNo}
          </div>
        </div>
      )}
      <hr />
      {s.receiptFooter && <div className="c">{s.receiptFooter}</div>}
    </div>
  );
}
