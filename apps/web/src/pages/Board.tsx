// SPDX-License-Identifier: GPL-3.0-or-later
// Màn hình TV treo ở quán: thứ tự thợ đến lượt, chữ to, tự cập nhật. Chỉ xem, không có nút.
import { useEffect, useState } from 'react';
import { Maximize, Scissors, WifiOff } from 'lucide-react';
import { t } from '../lib/i18n.ts';
import { useLive } from '../lib/live.ts';
import { cx } from '../components/ui.tsx';
import { useRotation } from './Rotation.tsx';

export default function Board() {
  const online = useLive();
  const q = useRotation();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(i);
  }, []);
  const r = q.data;
  return (
    <div className="flex h-full flex-col bg-slate-950 p-6 text-white sm:p-10">
      <header className="mb-6 flex items-center gap-4">
        <Scissors size={36} className="text-brand-400" />
        <h1 className="flex-1 truncate text-3xl font-bold sm:text-4xl">{r?.shopName ?? 'HOLO Salon'}</h1>
        {!online && (
          <span className="flex items-center gap-2 rounded-lg bg-amber-500/20 px-3 py-1 text-amber-300">
            <WifiOff size={18} /> {t('Mất kết nối, đang thử lại')}
          </span>
        )}
        <span className="text-3xl font-semibold tabular-nums text-white/80">{new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        <button className="rounded-lg p-2 text-white/40 hover:bg-white/10 hover:text-white" onClick={() => void document.documentElement.requestFullscreen?.()} title={t('Toàn màn hình')}>
          <Maximize size={22} />
        </button>
      </header>
      {!r ? null : r.queue.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-3xl text-white/50">{t('Chưa có thợ trong ca')}</div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-6 lg:flex-row">
          <section className="flex flex-col justify-center rounded-3xl bg-brand-600 p-8 lg:w-2/5">
            <div className="text-2xl font-semibold text-white/80">{t('Đến lượt')}</div>
            <div className="mt-2 break-words text-6xl font-bold leading-tight sm:text-7xl">{r.queue[0]!.name}</div>
          </section>
          <ol className="grid min-h-0 flex-1 auto-rows-min gap-3 overflow-hidden sm:grid-cols-2">
            {r.queue.slice(1).map((s, i) => (
              <li key={s.staffId} className={cx('flex items-center gap-4 rounded-2xl px-5 py-4', i === 0 ? 'bg-white/15' : 'bg-white/5')}>
                <span className="w-12 text-center text-4xl font-bold text-brand-300">{i + 2}</span>
                <span className="truncate text-3xl font-semibold">{s.name}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {r && r.onBreak.length > 0 && (
        <footer className="mt-6 text-xl text-white/60">
          {t('Đang nghỉ')}: {r.onBreak.map((s) => s.name).join(', ')}
        </footer>
      )}
    </div>
  );
}
