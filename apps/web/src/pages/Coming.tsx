// SPDX-License-Identifier: GPL-3.0-or-later
// Màn nghiệp vụ chưa làm (giai đoạn 1–2, docs/03-ke-hoach.md).
import { Hammer } from 'lucide-react';
import { t } from '../lib/i18n.ts';
import { Card, Empty } from '../components/ui.tsx';

export default function Coming() {
  return (
    <Card>
      <Empty icon={<Hammer size={32} />} title={t('Đang xây dựng')}>
        {t('Chức năng này có trong bản tiếp theo.')}
      </Empty>
    </Card>
  );
}
