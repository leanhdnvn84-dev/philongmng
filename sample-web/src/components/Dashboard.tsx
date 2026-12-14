'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { daysBetween, displayValue, titleOf, todayISO, type Data } from '@/lib/format';
import { MODULES } from '@/lib/schema';
import { Badge } from './ui';

export default function Dashboard() {
  const { state } = useStore();
  const data = state.data as Data;
  // Đặt ngày sau khi render để kết quả trên máy chủ và trình duyệt không lệch nhau.
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(todayISO()), []);

  const rooms = data.rooms;
  const occupied = rooms.filter((r) => r.status === 'occupied').length;
  const occupancy = rooms.length ? Math.round((occupied / rooms.length) * 100) : 0;
  const activeContracts = data.contracts.filter((c) => c.status === 'active');
  const monthlyRent = activeContracts.reduce((sum, c) => sum + Number(c.monthly_rent ?? 0), 0);
  const openMaintenance = data.maintenance.filter((m) => m.status !== 'done');
  const lowStock = data.equipment.filter((e) => Number(e.quantity) < Number(e.min_quantity));
  const expiring = today
    ? activeContracts
        .map((c) => ({ c, left: daysBetween(today, String(c.end_date)) }))
        .filter((x) => x.left >= 0 && x.left <= 60)
        .sort((a, b) => a.left - b.left)
    : [];

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Tổng quan</h1>
          <p className="muted">Số liệu được tính từ dữ liệu hiện có trên trình duyệt này.</p>
        </div>
      </div>

      <div className="kpis">
        <Kpi label="Tòa nhà" value={data.buildings.length} href="/buildings/" />
        <Kpi label="Tỷ lệ phòng đang thuê" value={`${occupancy}%`} sub={`${occupied} / ${rooms.length} phòng`} href="/rooms/" />
        <Kpi label="Hợp đồng đang hiệu lực" value={activeContracts.length} href="/contracts/" />
        <Kpi label="Tổng tiền thuê/tháng" value={monthlyRent.toLocaleString('vi-VN') + ' ₫'} href="/contracts/" />
        <Kpi label="Yêu cầu bảo trì chưa xong" value={openMaintenance.length} href="/maintenance/" />
        <Kpi label="Thiết bị dưới mức tối thiểu" value={lowStock.length} href="/equipment/" />
      </div>

      <div className="two-col">
        <section className="card">
          <h2>Hợp đồng sắp hết hạn (60 ngày)</h2>
          {expiring.length === 0 ? (
            <p className="muted">Không có hợp đồng nào sắp hết hạn.</p>
          ) : (
            <ul className="list">
              {expiring.map(({ c, left }) => (
                <li key={c.id}>
                  <span>{titleOf('contracts', c, data)}</span>
                  <Badge tone="warn">Còn {left} ngày</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Hoạt động gần đây</h2>
          {state.audit.length === 0 ? (
            <p className="muted">Chưa có thao tác nào.</p>
          ) : (
            <ul className="list">
              {state.audit.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <span>
                    {a.userName}: {a.action === 'create' ? 'thêm' : a.action === 'update' ? 'sửa' : a.action === 'delete' ? 'xóa' : a.action} {a.module} — {a.label}
                  </span>
                  <span className="muted small">{new Date(a.at).toLocaleString('vi-VN')}</span>
                </li>
              ))}
            </ul>
          )}
          <p>
            <Link href="/system/">Xem toàn bộ nhật ký →</Link>
          </p>
        </section>
      </div>

      <section className="card">
        <h2>Tầng và phòng</h2>
        <table>
          <thead>
            <tr>
              <th>Tòa nhà</th>
              <th>Tầng</th>
              <th>Phòng</th>
              <th>Diện tích</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {rooms.slice(0, 8).map((r) => (
              <tr key={r.id}>
                <td>{displayValue(MODULE_FIELD.building, r.building_id, data)}</td>
                <td>{String(r.floor)}</td>
                <td>{String(r.code)}</td>
                <td>{r.area_m2 ? `${r.area_m2} m²` : '—'}</td>
                <td>{displayValue(MODULE_FIELD.status, r.status, data)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

// Lấy định nghĩa trường từ schema để không lặp lại nguồn sự thật.
const roomFields = MODULES.rooms.fields;
const MODULE_FIELD = {
  building: roomFields.find((f) => f.key === 'building_id')!,
  status: roomFields.find((f) => f.key === 'status')!,
};

function Kpi({ label, value, sub, href }: { label: string; value: string | number; sub?: string; href: string }) {
  return (
    <Link href={href} className="kpi">
      <span className="muted small">{label}</span>
      <strong>{value}</strong>
      {sub && <span className="muted small">{sub}</span>}
    </Link>
  );
}
